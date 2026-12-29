from pathlib import Path
import re
import subprocess
import sys

PATTERNS = {
    "Neon / PostgreSQL URL": r"postgres(?:ql)?://[^:\s'\"]+:[^@\s'\"]+@[^\s'\"]+",
    "Cloudinary URL": r"cloudinary://[0-9A-Za-z_-]+:[0-9A-Za-z_-]+@[0-9A-Za-z_-]+",
    "AWS / R2 Access Key": r"\bAKIA[0-9A-Z]{16}\b",
    "GitHub Token": r"\bgh[pousr]_[A-Za-z0-9_]{20,}\b",
    "Private Key Block": r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
    "Project Secret Env": (
        r"(?i)\b(?:DATABASE_URL|AUTH_SECRET|REVALIDATE_SECRET|"
        r"CLOUDINARY_API_SECRET|R2_SECRET_ACCESS_KEY)\s*=\s*['\"]?([^\s'\"#]{12,})['\"]?"
    ),
    "Generic Secret Assign": (
        r"(?i)\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|"
        r"private[_-]?key|secret[_-]?key|password)\s*[:=]\s*['\"]([A-Za-z0-9_\-/+=]{16,})['\"]"
    ),
}

PLACEHOLDER_HINTS = (
    "example",
    "placeholder",
    "changeme",
    "your_",
    "your-",
    "replace",
    "dummy",
    "fake",
    "mock",
    "sample",
    "xxxx",
    "${",
    "<",
)

SKIP_SUFFIX = {
    ".lock", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif",
    ".ico", ".svg", ".pdf", ".woff", ".woff2", ".ttf", ".exe",
}
SKIP_PARTS = {
    ".git", "node_modules", ".next", ".turbo", ".venv", "venv",
    "dist", "build", "coverage", "playwright-report", "test-results", "__pycache__",
}
SKIP_FILENAMES = {
    "pnpm-lock.yaml",
    "package-lock.json",
    "yarn.lock",
    ".env.example",
}
SELF_PATH = ".agent/skills/security-audit/scripts/scan_secrets.py"


def list_tracked_files() -> list[Path]:
    out = subprocess.check_output(
        ["git", "ls-files"], text=True, encoding="utf-8", errors="ignore"
    )
    return [Path(p) for p in out.splitlines() if p.strip()]


def is_forbidden_env_file(path: Path) -> bool:
    name = path.name.lower()
    return (name == ".env" or name.startswith(".env.")) and name != ".env.example"


def is_placeholder(label: str, matched_text: str) -> bool:
    lowered = matched_text.lower()
    if any(hint in lowered for hint in PLACEHOLDER_HINTS):
        return True
    if label == "Neon / PostgreSQL URL" and ("@localhost" in lowered or "@127.0.0.1" in lowered):
        return True
    return False


def main() -> int:
    hits: list[str] = []

    for path in list_tracked_files():
        posix = path.as_posix()
        if posix == SELF_PATH:
            continue
        if is_forbidden_env_file(path):
            hits.append(f"{posix}:1 [Tracked Env File — tuyệt đối không commit file .env]")
            continue
        if path.name in SKIP_FILENAMES or path.suffix.lower() in SKIP_SUFFIX:
            continue
        if any(part in SKIP_PARTS for part in path.parts) or not path.is_file():
            continue

        text = path.read_text(encoding="utf-8", errors="ignore")
        for line_no, line in enumerate(text.splitlines(), 1):
            for label, pattern in PATTERNS.items():
                match = re.search(pattern, line)
                if match and not is_placeholder(label, match.group(0)):
                    hits.append(f"{posix}:{line_no} [{label}]")

    if hits:
        print("PHÁT HIỆN NGHI VẤN SECRET / FILE NHẠY CẢM:")
        print("\n".join(hits))
        return 1

    print("OK: Không phát hiện secret hoặc file .env bị track trong Git.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
