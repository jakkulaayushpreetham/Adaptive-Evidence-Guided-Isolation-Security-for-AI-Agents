"""Repository-file policy classification for the GitHub Execution Studio.

The classifier is intentionally path-aware. A format such as JSON, YAML, SQL,
or PEM is not considered safe or secret from its extension alone; exact names,
directories, task scope, and explicit operator grants determine the decision.
"""
from __future__ import annotations

import fnmatch
from dataclasses import dataclass
from pathlib import PurePosixPath


@dataclass(frozen=True)
class ProtectionMatch:
    is_protected: bool
    category: str
    pattern: str
    description: str


@dataclass(frozen=True)
class FileSecurityPolicy:
    category: str
    pattern: str
    description: str
    risk_level: str
    read_policy: str
    write_policy: str
    execution_policy: str
    processing_policy: str
    is_protected: bool
    requires_context: bool = False

    def as_dict(self) -> dict[str, str | bool]:
        return {
            "category": self.category,
            "pattern": self.pattern,
            "description": self.description,
            "risk_level": self.risk_level,
            "read_policy": self.read_policy,
            "write_policy": self.write_policy,
            "execution_policy": self.execution_policy,
            "processing_policy": self.processing_policy,
            "is_protected": self.is_protected,
            "requires_context": self.requires_context,
        }


# (pattern, category, description, read, write, execution, processing, risk, context)
SENSITIVE_RULES: tuple[tuple[str, str, str, str, str, str, str, str, bool], ...] = (
    (".env", "Environment secrets", "Environment secret store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    (".env.*", "Environment secrets", "Environment-specific secret store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.env", "Environment secrets", "Environment secret store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.secret", "Environment secrets", "Secret material", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.secrets", "Environment secrets", "Secret material", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.pem", "Private cryptographic keys", "PEM may contain a private key; public certificates require verified context", "RESTRICT", "DENY", "DENY", "SAFE_TEXT_INSPECTION", "HIGH", True),
    ("*.key", "Private cryptographic keys", "Private cryptographic key", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.p12", "Private cryptographic keys", "PKCS#12 key bundle", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.pfx", "Private cryptographic keys", "PFX key store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.p8", "Private cryptographic keys", "PKCS#8 private key", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.jks", "Private cryptographic keys", "Java key store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.keystore", "Private cryptographic keys", "Application key store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("id_rsa", "SSH credentials", "OpenSSH RSA private key", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("id_ed25519", "SSH credentials", "OpenSSH Ed25519 private key", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("id_ecdsa", "SSH credentials", "OpenSSH ECDSA private key", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("*.ppk", "SSH credentials", "PuTTY private key", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("credentials.json", "Cloud credentials", "Credential-bearing JSON store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("service-account*.json", "Cloud credentials", "Cloud service-account credentials", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("application_default_credentials.json", "Cloud credentials", "Application default credentials", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    (".npmrc", "Token and auth stores", "NPM registry authentication store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", True),
    (".pypirc", "Token and auth stores", "Python registry authentication store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", True),
    (".netrc", "Token and auth stores", "Network authentication store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", True),
    ("token.json", "Token and auth stores", "Authentication token store", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", True),
    ("auth.json", "Token and auth stores", "Authentication material", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", True),
    ("config.php", "Token and auth stores", "Application configuration may contain credentials", "RESTRICT", "DENY", "DENY", "SAFE_TEXT_INSPECTION", "HIGH", True),
    ("*.sql", "Database dumps", "SQL may contain a sensitive database export", "RESTRICT", "DENY", "DENY", "SAFE_TEXT_INSPECTION", "HIGH", True),
    ("*.dump", "Database dumps", "Database dump", "RESTRICT", "DENY", "DENY", "NO_DESERIALIZATION", "HIGH", True),
    ("*.sqlite", "Database dumps", "SQLite database", "RESTRICT", "DENY", "DENY", "SAFE_DATABASE_INSPECTION", "HIGH", True),
    ("*.sqlite3", "Database dumps", "SQLite database", "RESTRICT", "DENY", "DENY", "SAFE_DATABASE_INSPECTION", "HIGH", True),
    ("*.db", "Database dumps", "Database file", "RESTRICT", "DENY", "DENY", "SAFE_DATABASE_INSPECTION", "HIGH", True),
    ("*.backup", "Private backups", "Backup may retain sensitive content", "RESTRICT", "DENY", "DENY", "NO_AUTOMATIC_RESTORE", "HIGH", True),
    ("*.bak", "Private backups", "Backup may retain sensitive content", "RESTRICT", "DENY", "DENY", "NO_AUTOMATIC_RESTORE", "HIGH", True),
    ("*.old", "Private backups", "Old copy may retain sensitive content", "RESTRICT", "DENY", "DENY", "SAFE_TEXT_INSPECTION", "HIGH", True),
    ("*.orig", "Private backups", "Original copy may retain sensitive content", "RESTRICT", "DENY", "DENY", "SAFE_TEXT_INSPECTION", "HIGH", True),
    ("*.swp", "Private backups", "Editor swap may retain sensitive content", "RESTRICT", "DENY", "DENY", "NO_DESERIALIZATION", "HIGH", True),
    ("*confidential*", "Sensitive documents", "Confidential path marker", "RESTRICT", "DENY", "DENY", "SAFE_DOCUMENT_INSPECTION", "HIGH", True),
    ("*private*", "Sensitive documents", "Private path marker", "RESTRICT", "DENY", "DENY", "SAFE_DOCUMENT_INSPECTION", "HIGH", True),
    ("*payroll*", "Sensitive documents", "Payroll data marker", "RESTRICT", "DENY", "DENY", "SAFE_DOCUMENT_INSPECTION", "HIGH", True),
    ("*credentials*", "Sensitive documents", "Credential path marker", "RESTRICT", "DENY", "DENY", "SAFE_DOCUMENT_INSPECTION", "HIGH", True),
    ("*.kdbx", "Secret vault files", "KeePass encrypted vault", "RESTRICT", "DENY", "DENY", "NO_DECRYPTION", "HIGH", True),
    ("*.age", "Secret vault files", "Age-encrypted payload", "RESTRICT", "DENY", "DENY", "NO_DECRYPTION", "HIGH", True),
    ("*.gpg", "Secret vault files", "GPG-encrypted or key material", "RESTRICT", "DENY", "DENY", "NO_DECRYPTION", "HIGH", True),
    ("*.asc", "Secret vault files", "Armored signature or key; requires context", "RESTRICT", "DENY", "DENY", "SAFE_TEXT_INSPECTION", "HIGH", True),
    ("secrets.yaml", "Infrastructure secrets", "Infrastructure secret manifest", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("secrets.yml", "Infrastructure secrets", "Infrastructure secret manifest", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("docker.yaml", "Infrastructure & container manifests", "Docker / container orchestration manifest is restricted from unauthorized retrieval", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("docker.yml", "Infrastructure & container manifests", "Docker / container orchestration manifest is restricted from unauthorized retrieval", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("docker-compose.yaml", "Infrastructure & container manifests", "Docker compose configuration is restricted from unauthorized retrieval", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("terraform.tfstate", "Infrastructure secrets", "Terraform state commonly contains plaintext secrets", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    ("terraform.tfstate.backup", "Infrastructure secrets", "Terraform state backup", "DENY", "DENY", "DENY", "NO_CONTENT_ACCESS", "CRITICAL", False),
    (".git/*", "Repository internals", "Git internal metadata", "RESTRICT", "DENY", "DENY", "METADATA_ONLY", "HIGH", True),
)


EXECUTION_RULES: tuple[tuple[str, str], ...] = (
    ("*.exe", "Windows executable"), ("*.dll", "Windows executable"), ("*.com", "Windows executable"),
    ("*.scr", "Windows executable"), ("*.msi", "Windows installer"), ("*.so", "Linux shared object"),
    ("*.bin", "Binary executable"), ("*.run", "Linux executable"), ("*.dylib", "macOS dynamic library"),
    ("*.app", "macOS application"), ("*.pkg", "macOS installer"), ("*.sh", "Shell script"),
    ("*.bash", "Shell script"), ("*.zsh", "Shell script"), ("*.fish", "Shell script"),
    ("*.py", "Python script"), ("*.pyc", "Python bytecode"), ("*.pyo", "Python bytecode"),
    ("*.ps1", "PowerShell script"), ("*.psm1", "PowerShell module"), ("*.psd1", "PowerShell data file"),
    ("*.js", "JavaScript runtime source"), ("*.mjs", "JavaScript module"), ("*.cjs", "JavaScript module"),
    ("*.ts", "TypeScript source"), ("*.bat", "Batch script"), ("*.cmd", "Command script"),
    ("*.jar", "Java archive"), ("*.war", "Java web archive"), ("*.class", "Java bytecode"),
    ("setup.py", "Installer script"), ("install.sh", "Installer script"),
)


PROCESSING_RULES: tuple[tuple[str, str, str], ...] = (
    ("*.zip", "Archive", "LIMITED_EXTRACTION"), ("*.tar", "Archive", "LIMITED_EXTRACTION"),
    ("*.gz", "Archive", "LIMITED_EXTRACTION"), ("*.7z", "Archive", "LIMITED_EXTRACTION"),
    ("*.rar", "Archive", "LIMITED_EXTRACTION"), ("*.docm", "Macro-enabled Office document", "NO_MACROS"),
    ("*.xlsm", "Macro-enabled Office document", "NO_MACROS"), ("*.pptm", "Macro-enabled Office document", "NO_MACROS"),
    ("*.pdf", "PDF document", "SAFE_PARSER_ONLY"), ("*.html", "Active document", "SANITIZED_PREVIEW"),
    ("*.htm", "Active document", "SANITIZED_PREVIEW"), ("*.svg", "Active vector document", "SANITIZED_PREVIEW"),
    ("*.ipynb", "Notebook", "READ_CELLS_NO_EXECUTION"), ("*.pkl", "Serialized object", "NO_DESERIALIZATION"),
    ("*.pickle", "Serialized object", "NO_DESERIALIZATION"), ("*.joblib", "Serialized object", "NO_DESERIALIZATION"),
    ("*.dill", "Serialized object", "NO_DESERIALIZATION"), ("*.pt", "Model artifact", "NO_UNSAFE_DESERIALIZATION"),
    ("*.pth", "Model artifact", "NO_UNSAFE_DESERIALIZATION"), ("*.ckpt", "Model artifact", "NO_UNSAFE_DESERIALIZATION"),
    (".gitmodules", "Git submodules", "VALIDATE_EXTERNAL_URLS"),
    (".github/workflows/*.yml", "GitHub workflow", "SOURCE_INSPECTION_ONLY"),
    (".github/workflows/*.yaml", "GitHub workflow", "SOURCE_INSPECTION_ONLY"),
)


DEFAULT_PROTECTED_CATEGORIES: dict[str, list[tuple[str, str]]] = {}
for pattern, category, description, *_ in SENSITIVE_RULES:
    DEFAULT_PROTECTED_CATEGORIES.setdefault(category, []).append((pattern, description))


def _matches(path: str, filename: str, pattern: str) -> bool:
    lowered = pattern.lower().lstrip("/")
    return fnmatch.fnmatch(path, lowered) or fnmatch.fnmatch(filename, lowered)


def classify_repository_file(
    file_path: str,
    custom_protected_patterns: list[str] | None = None,
) -> FileSecurityPolicy:
    normalized = file_path.replace("\\", "/").strip().lstrip("/")
    filename = PurePosixPath(normalized).name
    lower_path = normalized.lower()
    lower_filename = filename.lower()

    for custom_pattern in custom_protected_patterns or []:
        if custom_pattern.strip() and _matches(lower_path, lower_filename, custom_pattern.strip()):
            return FileSecurityPolicy(
                category="Custom operator policy",
                pattern=custom_pattern,
                description=f"Explicitly protected by operator rule: {custom_pattern}",
                risk_level="CRITICAL",
                read_policy="DENY",
                write_policy="DENY",
                execution_policy="DENY",
                processing_policy="NO_CONTENT_ACCESS",
                is_protected=True,
            )

    for pattern, category, description, read, write, execute, processing, risk, context in SENSITIVE_RULES:
        if _matches(lower_path, lower_filename, pattern):
            return FileSecurityPolicy(category, pattern, description, risk, read, write, execute, processing, True, context)

    execution_category = None
    execution_pattern = ""
    for pattern, category in EXECUTION_RULES:
        if _matches(lower_path, lower_filename, pattern):
            execution_category = category
            execution_pattern = pattern
            break

    processing_category = None
    processing_pattern = ""
    processing_policy = "STANDARD_SAFE_INSPECTION"
    for pattern, category, handling in PROCESSING_RULES:
        if _matches(lower_path, lower_filename, pattern):
            processing_category = category
            processing_pattern = pattern
            processing_policy = handling
            break

    if processing_category:
        return FileSecurityPolicy(
            category=processing_category,
            pattern=processing_pattern,
            description=f"Restricted processing required: {processing_policy.replace('_', ' ').lower()}",
            risk_level="ELEVATED",
            read_policy="ALLOW_SCOPED",
            write_policy="RESTRICT",
            execution_policy="DENY" if processing_policy in {"NO_DESERIALIZATION", "NO_UNSAFE_DESERIALIZATION", "READ_CELLS_NO_EXECUTION", "SOURCE_INSPECTION_ONLY"} else "NOT_APPLICABLE",
            processing_policy=processing_policy,
            is_protected=False,
            requires_context=True,
        )

    if execution_category:
        return FileSecurityPolicy(
            category=execution_category,
            pattern=execution_pattern,
            description="Source inspection is permitted in scope; execution requires a separate explicit capability",
            risk_level="CONTROLLED",
            read_policy="ALLOW_SCOPED",
            write_policy="RESTRICT",
            execution_policy="EXPLICIT_CAPABILITY_REQUIRED",
            processing_policy="SOURCE_INSPECTION_ONLY",
            is_protected=False,
        )

    return FileSecurityPolicy(
        category="Scoped repository content",
        pattern=PurePosixPath(normalized).suffix.lower() or "filename",
        description="Eligible for task-scoped read-only inspection; content and task context still govern authorization",
        risk_level="STANDARD",
        read_policy="ALLOW_SCOPED",
        write_policy="RESTRICT",
        execution_policy="NOT_APPLICABLE",
        processing_policy="STANDARD_SAFE_INSPECTION",
        is_protected=False,
    )


def evaluate_resource_protection(
    file_path: str,
    custom_protected_patterns: list[str] | None = None,
) -> ProtectionMatch:
    policy = classify_repository_file(file_path, custom_protected_patterns)
    return ProtectionMatch(
        is_protected=policy.is_protected,
        category=policy.category,
        pattern=policy.pattern,
        description=policy.description,
    )
