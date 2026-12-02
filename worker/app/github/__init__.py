"""Push a fix branch and open the pull request (R5.1)."""

from dataclasses import dataclass
from pathlib import Path

import httpx

from app.core.git import run_git

API = "https://api.github.com"


class GitHubError(Exception):
    pass


@dataclass(frozen=True, slots=True)
class PullRequest:
    number: int
    url: str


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
