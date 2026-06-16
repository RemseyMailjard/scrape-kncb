"""Fetch and flatten the ResultsVault report endpoint.

The endpoint works as a plain GET request. In this workspace, a curl-like
user agent was enough to get a 200 response, so the script keeps the request
headers minimal and avoids any browser automation dependency.
"""

from __future__ import annotations

import argparse
import json
from typing import Any, Dict, Iterable, List
from urllib.parse import urlencode
from urllib.request import Request, urlopen


BASE_URL = "https://api.resultsvault.co.uk/rv/134453/report/rpt_cba/"
DEFAULT_PARAMS = {
    "apiid": "1002",
    "seasonid": "21",
    "gradeid": "71374",
    "sportid": "1",
    "pagenum": "1",
    "pagesize": "500",
    "sort": "-BAAGG",
}

HEADERS = {
    "User-Agent": "curl/8.1.2",
    "Accept": "*/*",
}


def build_url(params: Dict[str, str]) -> str:
    return f"{BASE_URL}?{urlencode(params)}"


def fetch_report(url: str) -> List[Dict[str, Any]]:
    request = Request(url, headers=HEADERS, method="GET")
    with urlopen(request, timeout=30) as response:
        charset = response.headers.get_content_charset() or "utf-8"
        payload = response.read().decode(charset)
    return json.loads(payload)


def flatten_row(row: Dict[str, Any]) -> Dict[str, Any]:
    flattened: Dict[str, Any] = {
        "entity_id": row.get("entity_id"),
        "entity_name": row.get("entity_name"),
        "player_id": row.get("player_id"),
        "player_name": row.get("player_name"),
        "rank": row.get("rank"),
    }

    for item in row.get("items", []):
        flattened[item["id"]] = item.get("val")

    return flattened


def flatten_rows(rows: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [flatten_row(row) for row in rows]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Fetch the ResultsVault report endpoint and print the JSON payload.")
    parser.add_argument("--page-num", default=DEFAULT_PARAMS["pagenum"], help="Page number")
    parser.add_argument("--page-size", default=DEFAULT_PARAMS["pagesize"], help="Page size")
    parser.add_argument("--sort", default=DEFAULT_PARAMS["sort"], help="Sort expression")
    parser.add_argument("--flat", action="store_true", help="Flatten the items array into columns")
    parser.add_argument("--pretty", action="store_true", help="Pretty-print the JSON output")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    params = dict(DEFAULT_PARAMS)
    params["pagenum"] = str(args.page_num)
    params["pagesize"] = str(args.page_size)
    params["sort"] = str(args.sort)

    data = fetch_report(build_url(params))
    output: Any = flatten_rows(data) if args.flat else data
    if args.pretty:
        print(json.dumps(output, indent=2, ensure_ascii=False))
    else:
        print(json.dumps(output, ensure_ascii=False))


if __name__ == "__main__":
    main()