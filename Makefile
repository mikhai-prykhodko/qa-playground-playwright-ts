# Shortcuts for the everyday commands. `make` alone lists them.
#
# Variables (combine freely):
#   ID=CART-01            test id(s), space-separated:  make t ID="CART-01 CHK-04"
#   PROJECT=ch-de         Playwright project(s):        make test PROJECT="ch-de uk-en"
#   APP=image             app under test:  (empty) = .env (BASE_URL)  ·  image = pinned Docker image
#                                          local = qa-playground:local  ·  source = ../qa-playground
#                                          https://… = any URL
#   ARGS="--headed"       anything else for Playwright: make t ID=CART-01 ARGS="--headed --repeat-each=3"

.DEFAULT_GOAL := help
SHELL := /bin/bash

ID ?=
PROJECT ?=
APP ?=
ARGS ?=

ifeq ($(APP),image)
  APP_ENV := BASE_URL=
else ifeq ($(APP),local)
  APP_ENV := BASE_URL= APP_IMAGE=qa-playground:local
else ifeq ($(APP),source)
  APP_ENV := BASE_URL= APP_MODE=source
else ifneq ($(APP),)
  APP_ENV := BASE_URL=$(APP)
endif

PW_ARGS := $(foreach p,$(PROJECT),--project=$(p)) $(ARGS)
PW := $(APP_ENV) npx playwright test
CHROMIUM_PROJECTS := ch-de ch-fr ch-it de-de at-de uk-en

.PHONY: help install \
        test t chrome debug smoke critical journeys features a11y i18n known-issues ui report \
        visual visual-update \
        check typecheck lint lint-fix format format-check test-ids clean

help: ## Show this help
	@echo "Usage: make <target> [ID=…] [PROJECT=…] [APP=image|local|source|<url>] [ARGS=…]"
	@echo
	@awk 'BEGIN {FS = ":.*## "} /^## / {printf "\n\033[1m%s\033[0m\n", substr($$0, 4)} /^[a-z0-9-]+:.*## / {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo
	@echo "Examples:"
	@echo "  make t ID=CART-01                     one test, in every project it belongs to"
	@echo "  make t ID=\"A11Y-01 CHK-04\" PROJECT=ch-de ARGS=--headed"
	@echo "  make test PROJECT=uk-en APP=image     one market against the pinned release"
	@echo "  make check                            everything CI checks before the tests"

## Setup
install: ## Install dependencies and Playwright browsers
	npm ci
	npx playwright install --with-deps chromium firefox webkit

## Run tests
test: ## Run all tests (PROJECT, APP, ARGS)
	$(PW) $(PW_ARGS)

t: ## Run tests by id: make t ID=CART-01
	@test -n "$(ID)" || { echo 'Give an id: make t ID=CART-01  (several: ID="CART-01 CHK-04")'; exit 2; }
	$(APP_ENV) node scripts/run-tests-by-id.mjs $(ID) $(PW_ARGS)

debug: ## Step through a test in the Playwright inspector: make debug ID=CART-01
	@test -n "$(ID)" || { echo 'Give an id: make debug ID=CART-01'; exit 2; }
	$(APP_ENV) node scripts/run-tests-by-id.mjs $(ID) --project=$(or $(firstword $(PROJECT)),ch-de) --debug $(ARGS)

chrome: ## Chrome only: all markets, no Firefox/WebKit/mobile (ID, ARGS)
ifeq ($(ID),)
	$(PW) $(foreach p,$(CHROMIUM_PROJECTS),--project=$(p)) $(ARGS)
else
	$(APP_ENV) node scripts/run-tests-by-id.mjs $(ID) $(foreach p,$(CHROMIUM_PROJECTS),--project=$(p)) $(ARGS)
endif

smoke: ## @smoke: quick check, also on mobile
	$(PW) --grep @smoke $(PW_ARGS)

critical: ## @critical: journeys that must never break
	$(PW) --grep @critical $(PW_ARGS)

journeys: ## specs/e2e: end-to-end journeys
	$(PW) specs/e2e $(PW_ARGS)

features: ## specs/features: page and component tests
	$(PW) specs/features $(PW_ARGS)

a11y: ## Accessibility: axe-core and WCAG checks
	$(PW) specs/cross-cutting/a11y $(PW_ARGS)

i18n: ## Localization tests
	$(PW) specs/cross-cutting/i18n $(PW_ARGS)

known-issues: ## Bug report: known bugs fail for real (expected to be red)
	KNOWN_ISSUES=report $(PW) $(PW_ARGS)

ui: ## Playwright UI mode
	$(PW) --ui $(PW_ARGS)

report: ## Open the last HTML report
	npx playwright show-report

## Visual regression (in the Playwright Docker image)
visual: ## Compare screenshots with the baselines
	$(APP_ENV) bash scripts/visual-docker.sh $(ARGS)

visual-update: ## Accept new baselines (review the diff first!)
	$(APP_ENV) bash scripts/visual-docker.sh --update-snapshots=all $(ARGS)

## Code quality
check: typecheck lint format-check test-ids ## Everything CI checks before the tests

typecheck: ## TypeScript
	npm run -s typecheck

lint: ## ESLint, zero warnings
	npm run -s lint

lint-fix: ## ESLint with auto-fix
	npm run -s lint:fix

format: ## Prettier: format all files
	npm run -s format

format-check: ## Prettier: check only
	npm run -s format:check

test-ids: ## Every test has a unique id
	npm run -s lint:test-ids

clean: ## Remove reports and test results
	rm -rf test-results playwright-report blob-report
