SHELL := /bin/bash
.SHELLFLAGS := -Eeu -o pipefail -c
.DEFAULT_GOAL := help

# Adapted from metaprogramming/typescript. No web server or database.
PNPM := pnpm --store-dir "$(CURDIR)/.cache/pnpm/store"
VERSION_SCRIPT := scripts/release.mjs

.PHONY: help doctor init check-deps check-format check-lint check-types check-knip check-jscpd check-tagref check audit-deps format test-unit test-property test-integration test-llm test test-all test-coverage build ci dev clean clean-cache infra-build infra-up infra-down infra-logs infra-down-clean migrate migrate-rollback migrate-status migrate-create deploy deploy-npm version major minor release upgrade-deps probe plugin-test diagrams docs evaluate
help: ## Show scaffold workflow targets
	@awk '/^[a-zA-Z0-9_-]+:.*##/ { printf "%-20s %s\n", substr($$1, 1, length($$1)-1), substr($$0, index($$0, "##") + 3) }' $(MAKEFILE_LIST)
doctor: ## Diagnose host prerequisites
	@for command in node pnpm claude tagref python3; do command -v $$command || true; done
	@$(PNPM) --version
init: ## Install frozen dependencies; does not install a Claude plugin
	@$(PNPM) install --frozen-lockfile
check-deps: ## Verify dependency metadata without writing lockfiles
	@$(PNPM) install --frozen-lockfile --lockfile-only --ignore-scripts
check-format: ## Check TypeScript and tooling formatting
	@$(PNPM) exec biome format src plugin/hooks plugin/tests tests scripts *.config.ts package.json tsconfig*.json
check-lint: ## Lint source and tooling
	@$(PNPM) exec biome lint src plugin/hooks plugin/tests tests scripts *.config.ts
check-types: ## Type-check the helper, adapter contract, and tooling
	@$(PNPM) exec tsc --noEmit -p tsconfig.json
check-knip: ## Find unused source and dependencies
	@$(PNPM) exec knip
check-jscpd: ## Detect duplicate source
	@$(PNPM) exec jscpd src tests --config .jscpd.json
check-tagref: ## Validate source references
	@tagref
check: check-deps check-format check-lint check-types check-knip check-jscpd check-tagref ## Run quality checks
format: ## Apply formatter and safe lint fixes
	@$(PNPM) exec biome check --write src plugin/hooks plugin/tests tests scripts *.config.ts package.json tsconfig*.json
audit-deps: ## Query dependency advisories; network required
	@$(PNPM) audit --audit-level=low
test-unit: ## Run helper-process, adapter, and release-tooling tests
	@$(PNPM) exec vitest run --config vitest.unit.config.ts
test-property: ## Run property selector; currently empty, not product proof
	@$(PNPM) exec vitest run --config vitest.property.config.ts
test-integration: ## Run integration selector; currently empty
	@$(PNPM) exec vitest run --config vitest.integration.config.ts
test-llm: ## Reserved paid-model selector; not authorized in this task
	@echo 'LLM tests are not implemented or authorized.' >&2; exit 2
test: test-unit test-property ## Run the offline implementation suite
test-all: ## Run all existing Vitest tests; no model calls exist
	@$(PNPM) exec vitest run --config vitest.config.ts
test-coverage: ## Report scaffold coverage, not product acceptance
	@$(PNPM) exec vitest run --coverage --config vitest.default.config.ts
build: check test ## Compile and stage the Node helper for the S1 mod
	@$(PNPM) run build
ci: check test audit-deps ## Run checks, tests, and online advisory audit
dev: ## Watch TypeScript checks; no server
	@$(PNPM) run dev
clean: ## Remove generated library and coverage artifacts
	@rm -rf dist coverage
clean-cache: ## Remove only this project's pnpm store after symlink checks
	@for path in .cache .cache/pnpm .cache/pnpm/store; do [ ! -L "$$path" ] || { echo "Refusing symlink cache path: $$path"; exit 2; }; done
	@rm -rf -- .cache/pnpm/store
infra-build infra-up infra-down infra-logs infra-down-clean migrate migrate-rollback migrate-status migrate-create deploy deploy-npm: ## Retained scaffold names; no server, database, or publishing path
	@echo '$@: not applicable to this local-only mod design.' >&2; exit 2
version: ## Print the commit-count version
	@node $(VERSION_SCRIPT) version
major: ## Bump major metadata only
	@node $(VERSION_SCRIPT) major
minor: ## Bump minor metadata only
	@node $(VERSION_SCRIPT) minor
release: ## Reserved name; no release authorized in this task
	@echo 'Release is not authorized in this design task.' >&2; exit 2
upgrade-deps: ## Deliberately update dependencies; requires lockfile write permission
	@$(PNPM) update --latest
plugin-test: ## Validate and test the S1 mod offline; no session or model
	@claude --version
	@claude plugin validate plugin
	@claude plugin test plugin
probe: ## Check the installed Claude middleware contract without a session or model
	@claude --version
	@claude plugin validate docs/research/probe
	@claude plugin test docs/research/probe
evaluate: ## Scan local native snapshots and run offline structural comparison; no models
	@node scripts/scan-native-compactions.mjs
	@node --experimental-strip-types scripts/evaluate.ts
diagrams: ## Regenerate scenes and render PNGs in isolated headless Chrome
	@python3 scripts/architecture_diagrams.py --force
	@node scripts/render_excalidraw.mjs docs/architecture/diagrams/*.excalidraw
docs: ## Inline PNGs into both architecture pages
	@python3 scripts/build_design.py
