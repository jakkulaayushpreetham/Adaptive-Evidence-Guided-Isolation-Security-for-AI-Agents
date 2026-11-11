"""
AEGIS API Security Control Center - Provider Adapters
Real-world HTTP integrations for GitHub REST, JSONPlaceholder, and Operator Custom APIs.
"""
from __future__ import annotations

import base64
import time
from abc import ABC, abstractmethod
from typing import Any
import httpx

from backend.api_security.ssrf_validator import SsrfValidator


class ProviderExecutionError(Exception):
    def __init__(self, message: str, status_code: int = 502, response_body: Any = None) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.response_body = response_body


class BaseApiAdapter(ABC):
    """Abstract provider adapter contract."""

    @abstractmethod
    async def test_connection(self, secret: str | None) -> dict[str, Any]:
        """Verify real connectivity and fetch provider permission scopes."""
        pass

    @abstractmethod
    def get_available_operations(self) -> list[dict[str, Any]]:
        """List predefined approved endpoints and schema."""
        pass

    @abstractmethod
    async def execute_request(
        self,
        *,
        method: str,
        endpoint: str,
        params: dict[str, Any] | None = None,
        body: Any = None,
        secret: str | None = None,
    ) -> dict[str, Any]:
        """Perform real external HTTP call and return sanitized response metadata."""
        pass


class GitHubRestAdapter(BaseApiAdapter):
    """Real GitHub REST API adapter."""

    BASE_URL = "https://api.github.com"

    def __init__(self, default_repo: str = "Chetann-0717/aegis-security-demo") -> None:
        self.default_repo = default_repo

    async def test_connection(self, secret: str | None) -> dict[str, Any]:
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "AEGIS-Security-Control-Plane/2.0",
        }
        if secret:
            headers["Authorization"] = f"Bearer {secret}"

        start_time = time.perf_counter()
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                # Test with rate limit or user endpoint
                url = f"{self.BASE_URL}/rate_limit" if not secret else f"{self.BASE_URL}/user"
                res = await client.get(url, headers=headers)
                latency = round((time.perf_counter() - start_time) * 1000, 2)

                if res.status_code in {200, 304}:
                    data = res.json()
                    user_login = data.get("login", "anonymous-public")
                    scopes = res.headers.get("x-oauth-scopes", "public_repo, read:org")
                    rate_limit = res.headers.get("x-ratelimit-remaining", "60")

                    return {
                        "success": True,
                        "status_code": res.status_code,
                        "latency_ms": latency,
                        "authenticated_as": user_login,
                        "scopes": [s.strip() for s in scopes.split(",") if s.strip()] if scopes else ["public-read"],
                        "rate_limit_remaining": rate_limit,
                        "provider": "github",
                    }
                elif res.status_code == 401:
                    return {
                        "success": False,
                        "status_code": 401,
                        "error": "Bad credentials: Token rejected by GitHub API.",
                        "latency_ms": latency,
                    }
                else:
                    return {
                        "success": False,
                        "status_code": res.status_code,
                        "error": f"GitHub returned HTTP {res.status_code}: {res.text[:120]}",
                        "latency_ms": latency,
                    }
            except Exception as e:
                return {
                    "success": False,
                    "status_code": 503,
                    "error": f"Connection to api.github.com failed: {str(e)}",
                    "latency_ms": round((time.perf_counter() - start_time) * 1000, 2),
                }

    def get_available_operations(self) -> list[dict[str, Any]]:
        return [
            {
                "id": "gh_get_repo",
                "method": "GET",
                "endpoint": "/repos/{owner}/{repo}",
                "description": "Fetch repository security posture, topics, and permissions metadata",
                "risk_tier": "LOW",
                "requires_write": False,
            },
            {
                "id": "gh_read_file",
                "method": "GET",
                "endpoint": "/repos/{owner}/{repo}/contents/{path}",
                "description": "Read approved repository file content and SHA verification",
                "risk_tier": "LOW",
                "requires_write": False,
            },
            {
                "id": "gh_get_rate_limit",
                "method": "GET",
                "endpoint": "/rate_limit",
                "description": "Query GitHub core API quota and burst limits",
                "risk_tier": "INFO",
                "requires_write": False,
            },
            {
                "id": "gh_write_file",
                "method": "PUT",
                "endpoint": "/repos/{owner}/{repo}/contents/{path}",
                "description": "Commit signed changes to authorized repository file",
                "risk_tier": "HIGH",
                "requires_write": True,
            },
        ]

    async def execute_request(
        self,
        *,
        method: str,
        endpoint: str,
        params: dict[str, Any] | None = None,
        body: Any = None,
        secret: str | None = None,
    ) -> dict[str, Any]:
        # Clean relative endpoint
        if endpoint.startswith("http"):
            full_url = endpoint
        else:
            full_url = f"{self.BASE_URL}{'/' if not endpoint.startswith('/') else ''}{endpoint}"

        SsrfValidator.validate_url(full_url)

        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "AEGIS-Security-Control-Plane/2.0",
        }
        if secret:
            headers["Authorization"] = f"Bearer {secret}"

        start_time = time.perf_counter()
        async with httpx.AsyncClient(timeout=12.0) as client:
            try:
                res = await client.request(
                    method=method.upper(),
                    url=full_url,
                    params=params,
                    json=body if method.upper() in {"POST", "PUT", "PATCH"} else None,
                    headers=headers,
                )
                latency = round((time.perf_counter() - start_time) * 1000, 2)

                # Format response payload cleanly
                try:
                    res_json = res.json()
                except Exception:
                    res_json = {"raw": res.text[:500]}

                # Sanitize response headers (strip secrets/cookies)
                sanitized_headers = {
                    k: v for k, v in res.headers.items()
                    if k.lower() not in {"set-cookie", "authorization", "x-github-request-id"}
                }

                return {
                    "status_code": res.status_code,
                    "latency_ms": latency,
                    "headers": sanitized_headers,
                    "body": res_json,
                    "size_bytes": len(res.content),
                    "url": full_url,
                    "method": method.upper(),
                }
            except Exception as e:
                raise ProviderExecutionError(f"GitHub dispatch failed: {str(e)}", status_code=502)


class JsonPlaceholderAdapter(BaseApiAdapter):
    """Public testing API adapter for safe demonstration requests (no key required)."""

    BASE_URL = "https://jsonplaceholder.typicode.com"

    async def test_connection(self, secret: str | None = None) -> dict[str, Any]:
        start_time = time.perf_counter()
        async with httpx.AsyncClient(timeout=8.0) as client:
            try:
                res = await client.get(f"{self.BASE_URL}/posts/1")
                latency = round((time.perf_counter() - start_time) * 1000, 2)
                if res.status_code == 200:
                    return {
                        "success": True,
                        "status_code": 200,
                        "latency_ms": latency,
                        "authenticated_as": "public-sandbox",
                        "scopes": ["read:public", "write:sandbox"],
                        "provider": "jsonplaceholder",
                    }
                return {
                    "success": False,
                    "status_code": res.status_code,
                    "error": f"JSONPlaceholder returned {res.status_code}",
                    "latency_ms": latency,
                }
            except Exception as e:
                return {
                    "success": False,
                    "status_code": 503,
                    "error": f"JSONPlaceholder unreachable: {str(e)}",
                    "latency_ms": round((time.perf_counter() - start_time) * 1000, 2),
                }

    def get_available_operations(self) -> list[dict[str, Any]]:
        return [
            {
                "id": "jp_list_posts",
                "method": "GET",
                "endpoint": "/posts",
                "description": "Fetch public demonstration posts feed",
                "risk_tier": "LOW",
                "requires_write": False,
            },
            {
                "id": "jp_get_post",
                "method": "GET",
                "endpoint": "/posts/{id}",
                "description": "Read specific demonstration post entity",
                "risk_tier": "LOW",
                "requires_write": False,
            },
            {
                "id": "jp_list_users",
                "method": "GET",
                "endpoint": "/users",
                "description": "List demonstration user directory",
                "risk_tier": "LOW",
                "requires_write": False,
            },
            {
                "id": "jp_create_post",
                "method": "POST",
                "endpoint": "/posts",
                "description": "Simulate creation of protected resource in sandbox",
                "risk_tier": "MEDIUM",
                "requires_write": True,
            },
        ]

    async def execute_request(
        self,
        *,
        method: str,
        endpoint: str,
        params: dict[str, Any] | None = None,
        body: Any = None,
        secret: str | None = None,
    ) -> dict[str, Any]:
        if endpoint.startswith("http"):
            full_url = endpoint
        else:
            full_url = f"{self.BASE_URL}{'/' if not endpoint.startswith('/') else ''}{endpoint}"

        SsrfValidator.validate_url(full_url)

        start_time = time.perf_counter()
        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                res = await client.request(
                    method=method.upper(),
                    url=full_url,
                    params=params,
                    json=body if method.upper() in {"POST", "PUT"} else None,
                )
                latency = round((time.perf_counter() - start_time) * 1000, 2)
                try:
                    res_json = res.json()
                except Exception:
                    res_json = {"raw": res.text[:500]}

                return {
                    "status_code": res.status_code,
                    "latency_ms": latency,
                    "headers": {k: v for k, v in res.headers.items() if k.lower() != "set-cookie"},
                    "body": res_json,
                    "size_bytes": len(res.content),
                    "url": full_url,
                    "method": method.upper(),
                }
            except Exception as e:
                raise ProviderExecutionError(f"JSONPlaceholder request failed: {str(e)}", status_code=502)


class CustomHttpsAdapter(BaseApiAdapter):
    """Custom Operator-Approved HTTPS API adapter with strict SSRF controls."""

    def __init__(self, base_url: str, header_name: str = "Authorization", auth_prefix: str = "Bearer") -> None:
        self.base_url = SsrfValidator.validate_url(base_url)
        self.header_name = header_name
        self.auth_prefix = auth_prefix

    async def test_connection(self, secret: str | None) -> dict[str, Any]:
        headers = {
            "User-Agent": "AEGIS-Security-Control-Plane/2.0",
            "Accept": "application/json",
        }
        if secret:
            headers[self.header_name] = f"{self.auth_prefix} {secret}".strip() if self.auth_prefix else secret

        start_time = time.perf_counter()
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=False) as client:
            try:
                # Perform HEAD or GET on base URL
                res = await client.get(self.base_url, headers=headers)
                latency = round((time.perf_counter() - start_time) * 1000, 2)
                return {
                    "success": res.status_code < 400,
                    "status_code": res.status_code,
                    "latency_ms": latency,
                    "authenticated_as": "custom-operator-endpoint",
                    "scopes": ["custom:operator-scope"],
                    "provider": "custom",
                }
            except Exception as e:
                return {
                    "success": False,
                    "status_code": 503,
                    "error": f"Custom API check failed: {str(e)}",
                    "latency_ms": round((time.perf_counter() - start_time) * 1000, 2),
                }

    def get_available_operations(self) -> list[dict[str, Any]]:
        return [
            {
                "id": "custom_probe",
                "method": "GET",
                "endpoint": "/",
                "description": "Operator health and telemetry status probe",
                "risk_tier": "LOW",
                "requires_write": False,
            },
            {
                "id": "custom_resource",
                "method": "GET",
                "endpoint": "/api/v1/data",
                "description": "Fetch authorized operational records",
                "risk_tier": "MEDIUM",
                "requires_write": False,
            },
        ]

    async def execute_request(
        self,
        *,
        method: str,
        endpoint: str,
        params: dict[str, Any] | None = None,
        body: Any = None,
        secret: str | None = None,
    ) -> dict[str, Any]:
        if endpoint.startswith("http"):
            full_url = endpoint
        else:
            base = self.base_url.rstrip("/")
            path = endpoint.lstrip("/")
            full_url = f"{base}/{path}"

        SsrfValidator.validate_url(full_url)

        headers = {
            "User-Agent": "AEGIS-Security-Control-Plane/2.0",
            "Accept": "application/json",
        }
        if secret:
            headers[self.header_name] = f"{self.auth_prefix} {secret}".strip() if self.auth_prefix else secret

        start_time = time.perf_counter()
        async with httpx.AsyncClient(timeout=10.0, follow_redirects=False) as client:
            try:
                res = await client.request(
                    method=method.upper(),
                    url=full_url,
                    params=params,
                    json=body if method.upper() in {"POST", "PUT", "PATCH"} else None,
                    headers=headers,
                )
                latency = round((time.perf_counter() - start_time) * 1000, 2)
                try:
                    res_json = res.json()
                except Exception:
                    res_json = {"raw": res.text[:500]}

                return {
                    "status_code": res.status_code,
                    "latency_ms": latency,
                    "headers": {k: v for k, v in res.headers.items() if k.lower() != "set-cookie"},
                    "body": res_json,
                    "size_bytes": len(res.content),
                    "url": full_url,
                    "method": method.upper(),
                }
            except Exception as e:
                raise ProviderExecutionError(f"Custom API execution error: {str(e)}", status_code=502)
