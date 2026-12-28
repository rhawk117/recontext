SHELL := /usr/bin/env bash
BUN ?= bun
.DEFAULT_GOAL := help

.PHONY: help sync hooks format lint typecheck validate test test-smoke test-deep test-mod mutate check

help: ## Show available targets
	@awk 'BEGIN {FS = ":.*## "; printf "Usage: make <target>\n\nTargets:\n"} /^[a-zA-Z0-9_.-]+:.*## / {printf "  %-12s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

sync: ## Install dependencies exactly as locked in bun.lock
	$(BUN) install --frozen-lockfile

hooks: ## Install the prek git hooks
	$(BUN) run hooks

format: ## Run the prek format hooks on all files
	$(BUN) run format

lint: ## Run the prek lint hooks on all files, including tsc and plugin validation
	$(BUN) run lint

typecheck: ## Type-check the tooling, the mod and the mod tests
	$(BUN) run typecheck

validate: ## Validate the plugin strictly with the locked Claude Code
	$(BUN) run validate

test: ## Run the Vitest specs at the standard tier
	$(BUN) run test

test-smoke: ## Run the smoke tier, skipping specs tagged slow
	$(BUN) run test:smoke

test-deep: ## Run every property at the deep tier
	$(BUN) run test:deep

test-mod: ## Run the mod tests with the locked Claude Code
	$(BUN) run test:mod

mutate: ## Run Stryker over src/core and write reports/mutation
	$(BUN) run mutate

check: lint test test-mod mutate ## Run everything CI runs on a pull request
