.PHONY: check

# The stamp-spec release whose stamp-check checks MIGRATIONS.md and the stamps
# in .agents/. It runs through uvx, so it needs uv.
STAMP_SPEC := v0.3.0

# Everything CI checks. Run it before every push.
check:
	python3 tools/check.py
	uvx --from git+https://github.com/chocs-cat/stamp-spec@$(STAMP_SPEC) stamp-check
	python3 -m unittest discover -s tests
	@if command -v claude >/dev/null 2>&1; then \
		claude plugin validate . && claude plugin validate plugins/relay && \
		claude plugin validate plugins/relay-band && claude plugin test plugins/relay-band; \
	else \
		echo "skipped: claude plugin validate and test (claude is not on PATH)"; \
	fi
