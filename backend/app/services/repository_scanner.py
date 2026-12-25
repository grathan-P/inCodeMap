
import os

from pathlib import Path

from app.models.repository_file import RepositoryFile


LANGUAGE_MAP = {
    ".py": "Python",
    ".java": "Java",
    ".js": "JavaScript",
    ".jsx": "JavaScript",
    ".ts": "TypeScript",
    ".tsx": "TypeScript",
    ".c": "C",
    ".h": "C/C++",
    ".cpp": "C++",
    ".hpp": "C++",
    ".cs": "C#",
    ".go": "Go",
    ".rs": "Rust",
    ".php": "PHP",
    ".rb": "Ruby",
    ".swift": "Swift",
    ".kt": "Kotlin",
    ".dart": "Dart",
    ".html": "HTML",
    ".css": "CSS",
    ".scss": "SCSS",
    ".sql": "SQL",
    ".sh": "Shell",
    ".ps1": "PowerShell",
    ".yaml": "YAML",
    ".yml": "YAML",
    ".json": "JSON",
    ".xml": "XML",
    ".md": "Markdown",
}

SOURCE_EXTENSIONS = set(LANGUAGE_MAP.keys())

DOCUMENTATION_EXTENSIONS = {
    ".md", ".rst", ".txt", ".adoc"
}

CONFIG_FILENAMES = {
    "dockerfile",
    "makefile",
    "package.json",
    "tsconfig.json",
    "pyproject.toml",
    "requirements.txt",
    "pom.xml",
    "build.gradle",
    "cargo.toml",
    ".gitignore",
    ".dockerignore",
    ".env.example",
}

IGNORED_DIRECTORIES = {
    ".git",
    "node_modules",
    ".venv",
    "venv",
    "__pycache__",
    ".next",
    "dist",
    "build",
    "coverage",
    ".pytest_cache",
    ".mypy_cache",
    ".idea",
    ".vscode",
    "target",
}


class RepositoryScanner:

    @staticmethod
    def detect_category(filename: str, extension: str) -> str:

        lower_name = filename.lower()

        if lower_name in CONFIG_FILENAMES:
            return "configuration"

        if extension in DOCUMENTATION_EXTENSIONS:
            return "documentation"

        if extension in SOURCE_EXTENSIONS:
            return "source_code"

        return "other"

    @staticmethod
    def is_binary(path: Path) -> bool:

        try:
            with path.open("rb") as file:
                sample = file.read(8192)

            return b"\x00" in sample

        except OSError:
            return True

    @classmethod
    def scan_repository(
        cls,
        workspace: Path,
        import_id: int
    ) -> list[RepositoryFile]:

        records = []

        for root, directories, files in os.walk(
            workspace,
            followlinks=False
        ):

            root_path = Path(root)

            directories[:] = sorted(
                directory
                for directory in directories
                if directory not in IGNORED_DIRECTORIES
                and not (root_path / directory).is_symlink()
            )

            for filename in files:

                path = root_path / filename

                if path.is_symlink() or not path.is_file():
                    continue

                relative_path = path.relative_to(
                    workspace
                ).as_posix()

                extension = path.suffix.lower()

                size = path.stat().st_size

                binary = cls.is_binary(path)

                language = LANGUAGE_MAP.get(extension)

                category = cls.detect_category(
                    filename,
                    extension
                )

                records.append(
                    RepositoryFile(
                        import_id=import_id,
                        relative_path=relative_path,
                        filename=filename,
                        extension=extension,
                        language=language,
                        category=category,
                        size_bytes=size,
                        is_binary=binary
                    )
                )

        return records
