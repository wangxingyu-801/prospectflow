import os
from uuid import uuid4
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL

from backend.auth import current_user
from backend.db_models import Base
from backend.main import app
from backend.usage_limits import reserve_on_connection


TEST_DATABASE = "nordic_prospect_test"


def test_daily_limit_is_atomic_across_concurrent_users(database_engine):
    from fastapi import HTTPException

    with database_engine.begin() as connection:
        connection.execute(text("CREATE TABLE users (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY)"))
        sql = (Path(__file__).parent.parent / "backend/create_api_usage.sql").read_text()
        for statement in sql.split(";"):
            if statement.strip():
                connection.exec_driver_sql(statement)
        users = [connection.execute(text("INSERT INTO users DEFAULT VALUES RETURNING id")).scalar_one() for _ in range(12)]

    def submit(user_id):
        try:
            with database_engine.begin() as connection:
                reserve_on_connection(connection, user_id, "search")
            return True
        except HTTPException as error:
            assert error.status_code == 429
            return False

    with ThreadPoolExecutor(max_workers=12) as pool:
        outcomes = list(pool.map(submit, users))
    assert sum(outcomes) == 10
    with database_engine.connect() as connection:
        assert connection.execute(text("SELECT COUNT(*) FROM api_usage WHERE category = 'search'")).scalar_one() == 10


@pytest.fixture
def database_engine():
    password = os.environ.get("PGPASSWORD")

    if not password:
        pytest.fail(
            "没有找到数据库密码。请在运行测试的同一个终端设置 PGPASSWORD。"
        )

    url = URL.create(
        drivername="postgresql+psycopg",
        username="nordic_admin",
        password=password,
        host="127.0.0.1",
        port=int(os.environ.get("TEST_DATABASE_PORT", "5433")),
        database=TEST_DATABASE,
    )

    # 每次测试使用随机生成的独立 schema。
    schema = f"pytest_{uuid4().hex}"

    admin_engine = create_engine(url)

    with admin_engine.begin() as connection:
        actual_database = connection.execute(
            text("SELECT current_database()")
        ).scalar_one()

        if actual_database != TEST_DATABASE:
            raise RuntimeError("不是测试数据库，停止测试。")

        connection.execute(text(f'CREATE SCHEMA "{schema}"'))

    engine = create_engine(
        url,
        connect_args={
            "options": f"-csearch_path={schema}",
        },
    )

    try:
        # 只在本次临时 schema 创建测试所需的表。
        Base.metadata.create_all(engine)
        yield engine
    finally:
        engine.dispose()

        # 只删除本次随机创建的测试 schema。
        with admin_engine.begin() as connection:
            connection.execute(
                text(f'DROP SCHEMA IF EXISTS "{schema}" CASCADE')
            )

        admin_engine.dispose()


@pytest.fixture
def client(database_engine, monkeypatch):
    # 模拟已经登录的账户，不创建真实用户或登录会话。
    active_user = {"id": 101, "email": "account-a@example.com"}

    def get_test_user():
        return active_user

    app.dependency_overrides[current_user] = get_test_user

    # 将公司、草稿、销售阶段接口指向测试数据库。
    monkeypatch.setattr(
        "backend.database.create_database_engine",
        lambda: database_engine,
    )
    monkeypatch.setattr(
        "backend.email_drafts.create_database_engine",
        lambda: database_engine,
    )
    monkeypatch.setattr(
        "backend.sales_pipeline.create_database_engine",
        lambda: database_engine,
    )

    try:
        with TestClient(app) as test_client:
            yield test_client, active_user
    finally:
        app.dependency_overrides.clear()


def create_company(client, name, domain):
    return client.post(
        "/api/companies",
        json={
            "name": name,
            "domain": domain,
            "market": "Sweden",
        },
    )


def test_company_domain_and_user_isolation(client):
    test_client, active_user = client

    # 账户 A 保存测试公司。
    response_a = create_company(
        test_client,
        "Account A Company",
        "shared-test.example",
    )

    assert response_a.status_code == 201
    company_a_id = response_a.json()["id"]

    # 账户 A 重复保存同一个域名，应被拒绝。
    duplicate = create_company(
        test_client,
        "Account A Duplicate",
        "shared-test.example",
    )

    assert duplicate.status_code == 409

    # 切换到模拟账户 B。
    active_user["id"] = 202
    active_user["email"] = "account-b@example.com"

    # 账户 B 可以保存相同域名。
    response_b = create_company(
        test_client,
        "Account B Company",
        "shared-test.example",
    )

    assert response_b.status_code == 201
    company_b_id = response_b.json()["id"]

    # 账户 B 的列表中只能看到自己的公司。
    list_b = test_client.get("/api/companies")

    assert list_b.status_code == 200
    assert {company["id"] for company in list_b.json()} == {
        company_b_id
    }

    # 账户 B 不能修改账户 A 的公司。
    update_a = test_client.put(
        f"/api/companies/{company_a_id}",
        json={
            "name": "Unauthorized Change",
            "domain": "changed.example",
            "market": "Sweden",
        },
    )

    assert update_a.status_code == 404

    # 账户 B 不能查看账户 A 公司的销售记录和草稿。
    pipeline_a = test_client.get(
        f"/api/companies/{company_a_id}/pipeline"
    )
    drafts_a = test_client.get(
        f"/api/companies/{company_a_id}/drafts"
    )

    assert pipeline_a.status_code == 404
    assert drafts_a.status_code == 404

    # 切回账户 A，确认仍然只能看到自己的公司。
    active_user["id"] = 101
    active_user["email"] = "account-a@example.com"

    list_a = test_client.get("/api/companies")

    assert list_a.status_code == 200
    assert {company["id"] for company in list_a.json()} == {
        company_a_id
    }
