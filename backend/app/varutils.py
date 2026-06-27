import re

VAR_PATTERN = re.compile(r"\{\{\s*([\w.\-]+)\s*\}\}")


def resolve_vars(text: str, variables: dict) -> str:
    if not text:
        return text

    def replacer(match):
        key = match.group(1)
        return str(variables.get(key, match.group(0)))

    return VAR_PATTERN.sub(replacer, text)


def build_var_map(environment) -> dict:
    if not environment:
        return {}
    return {
        v.key: v.value
        for v in environment.variables
        if v.enabled
    }
