# Show the recipes.
default:
    @just --list

# Install the Ruby and Node packages from their lockfiles.
install:
    bundle install
    pnpm install --frozen-lockfile

# The site in _site/: Jekyll's pages, then their code blocks coloured by Shiki.
build:
    bundle exec jekyll build
    node tools/highlight/cli.mjs --site _site

# Build, then serve at http://localhost:4000; rerun it after an edit.
serve: build
    bundle exec jekyll serve --skip-initial-build --no-watch

# The highlighter's tests.
test *args:
    pnpm exec vitest run {{ args }}
