import json
from unittest.mock import patch

from backend.company_extraction import extract_companies
from backend.models import SearchSource


def test_extraction_prefills_suggestions_and_rejects_invalid_websites(monkeypatch):
    monkeypatch.setenv('GEMINI_API_KEY', 'test-key')
    sources = [SearchSource(title='Companies', url='https://news.example/article',
                            content='Acme operates at https://acme.example. Beta is also mentioned.')]
    response = {'candidates': [{'finishReason': 'STOP', 'content': {'parts': [{'text': json.dumps({
        'companies': [
            {'name': 'Acme', 'description': 'Acme', 'source_url': 'https://news.example/article',
             'website': 'https://acme.example'},
            {'name': 'Beta', 'description': 'Beta', 'source_url': 'https://news.example/article',
             'website': 'https://invented.example'},
            {'name': 'Gamma', 'description': 'Gamma', 'source_url': 'https://news.example/article',
             'website': 'https://user:password@bad.example'},
        ]})}]}}]}
    with patch('backend.company_extraction.read_gemini_json', return_value=response):
        companies = extract_companies(sources).companies
    assert companies[0].website == 'acme.example'
    assert companies[1].website == 'invented.example'
    assert companies[2].website == ''
