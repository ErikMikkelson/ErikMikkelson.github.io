# ErikMikkelson.github.io

Erik Mikkelson's blog about software engineering: https://erikmikkelson.github.io/

Jekyll builds the pages, then `tools/highlight` colours their code blocks with Shiki.

## Setup

Nix and direnv provide every tool: `direnv allow` once, then `just install`.

## Commands

| Command        | What it does                                                     |
| -------------- | ---------------------------------------------------------------- |
| `just serve`   | Build and serve the site at http://localhost:4000                |
| `just check`   | Format check, tests and build                                    |
| `just format`  | Format the tree in place                                         |
| `just update`  | Update the Nix inputs, gems and Node packages to their latest    |

`just` alone lists every recipe.

## Writing a post

Add `_posts/<yyyy-mm-dd>-<slug>.markdown`:

```
---
layout: post
title: "The title"
description: "The line shown under it on the home page"
---
```

A code block is coloured when its fence names a language Shiki knows; a name it does not know fails the build.

## Publishing

A push to `master` builds the site and publishes it to GitHub Pages: `.github/workflows/publish.yml`. The workflow
names its own Ruby and Node versions, so change them there when they change in `nix/modules/devShell.nix`.
