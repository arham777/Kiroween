"""Push a fix branch and open the pull request (R5.1)."""

import time
from dataclasses import dataclass
from pathlib import Path

import httpx
import jwt

from app.core.git import run_git

API = "https://api.github.com"


class GitHubError(Exception):
    pass


@dataclass(frozen=True, slots=True)
class PullRequest:
    number: int
    url: str


async def installation_token(app_id: str, private_key: str, installation_id: int) -> str:
    """A one-hour token scoped to the repositories the user chose when connecting GitHub."""
    now = int(time.time())
    # iat is backdated a minute because GitHub rejects tokens issued "in the future" by clock drift.
    pem = private_key.replace(r"\n", "\n")
    app_jwt = jwt.encode({"iat": now - 60, "exp": now + 540, "iss": app_id}, pem, "RS256")
    headers = {"Authorization": f"Bearer {app_jwt}", "Accept": "application/vnd.github+json"}
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(f"{API}/app/installations/{installation_id}/access_tokens", headers=headers)
    if response.status_code != 201:
        raise GitHubError(f"GitHub refused a token for installation {installation_id} ({response.status_code}).")
    token: str = response.json()["token"]
    return token


async def push_branch(root: Path, workdir: Path, branch: str, token: str) -> None:
    await run_git(["push", "origin", f"HEAD:refs/heads/{branch}"], cwd=root, token=token, workdir=workdir)


async def open_pr(repo: str, head: str, base: str, title: str, body: str, token: str) -> PullRequest:
    headers = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {"title": title, "head": head, "base": base, "body": body}
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(f"{API}/repos/{repo}/pulls", json=payload, headers=headers)
    if response.status_code != 201:
        raise GitHubError(
            f"GitHub refused the pull request ({response.status_code}): {response.json().get('message', '')}"
        )
    data = response.json()
    return PullRequest(number=data["number"], url=data["html_url"])
