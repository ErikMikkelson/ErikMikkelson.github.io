# ErikMikkelson.github.io — every command the repository runs, defined once.
# The devShell provides just itself, so outside it: direnv exec . just <recipe>

# Show the recipes.
default:
    @just --list

# Install the Ruby and Node packages from their lockfiles.
install:
    bundle install
    pnpm install --frozen-lockfile

# Update every dependency to its latest version: the Nix inputs, the gems and the Node packages.
update:
    nix flake update --flake ./nix
    direnv exec . bundle update --bundler
    direnv exec . bundle update --all
    direnv exec . pnpm update --latest

# The site in _site/: Jekyll's pages, then their code blocks coloured by Shiki.
build:
    bundle exec jekyll build
    node tools/highlight/cli.mjs --site _site

# Build, then serve at http://localhost:4000; rerun it after an edit.
serve: build
    bundle exec jekyll serve --skip-initial-build --no-watch

# The highlighter's tests; name test files or a -t pattern to run fewer.
test *args:
    pnpm exec vitest run {{ args }}

# Format the tree in place.
format:
    treefmt

# Every gate: the format check, the tests and the build.
check:
    treefmt --ci
    just test
    just build
