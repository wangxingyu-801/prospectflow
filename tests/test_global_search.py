import pytest
from pydantic import ValidationError
from unittest.mock import patch

from backend.models import DiscoveryJobRequest
from backend.search_query import build_company_query
from backend.tavily_search import search_companies


@pytest.mark.parametrize('market', ['Japan', 'United States', 'Germany', 'Sweden'])
def test_search_accepts_markets_outside_nordics(market):
    request = DiscoveryJobRequest(market=market, keyword='healthcare', source='direct')
    assert request.market == market
    query = build_company_query(request.market, request.keyword)
    assert market in query and 'healthcare' in query
    assert 'SaaS' not in query


def test_unspecified_market_searches_worldwide():
    assert 'worldwide' in build_company_query(None, 'logistics')
    assert 'Nordic' not in build_company_query(None, 'logistics')


def test_market_is_trimmed_and_bounded():
    assert DiscoveryJobRequest(market='  Japan  ').market == 'Japan'
    with pytest.raises(ValidationError):
        DiscoveryJobRequest(market='x' * 101)


def test_tavily_receives_selected_global_market(monkeypatch):
    monkeypatch.setenv('TAVILY_API_KEY', 'test-key')
    with patch('backend.tavily_search.TavilyClient') as client:
        client.return_value.search.return_value = {'results': []}
        assert search_companies('Japan', 'healthcare') == []
        query = client.return_value.search.call_args.kwargs['query']
        assert 'Japan' in query and 'healthcare' in query
        assert 'Nordic' not in query and 'SaaS' not in query
