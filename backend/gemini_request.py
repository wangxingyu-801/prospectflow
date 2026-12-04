import json
import time
from urllib.error import HTTPError
from urllib.request import urlopen


def read_gemini_json(request):
    """Retry one temporary server error; keep a timeout on each attempt."""
    for attempt in range(2):
        try:
            with urlopen(request, timeout=30) as response:
                return json.load(response)

        except HTTPError as error:
            temporary_errors = {500, 502, 503, 504}

            if error.code not in temporary_errors or attempt == 1:
                raise

            time.sleep(1)