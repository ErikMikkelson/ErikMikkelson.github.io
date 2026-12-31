{
  inputs,
  pkgs,
  ...
}:
inputs.devenv.lib.mkShell {
  inherit inputs pkgs;

  modules = [
    {
      dotenv.disableHint = true;

      # Node 25+ ships no corepack, so it is its own package below; corepack activates pnpm from package.json's
      # packageManager.
      languages.javascript = {
        enable = true;
        package = pkgs.nodejs_26;
      };
      env.COREPACK_ENABLE_DOWNLOAD_PROMPT = "0";
      env.DO_NOT_TRACK = "1";

      packages = [
        pkgs.corepack
        pkgs.just # the justfile: every command the repository runs
        pkgs.ruby_4_0
        # treefmt.toml names each formatter, and allow-missing-formatter is false: one missing here fails `format`.
        pkgs.treefmt
        pkgs.nixfmt # *.nix
      ];
      env.BUNDLE_PATH = "vendor/bundle";

      env.LANG = "en_US.UTF-8";
      env.LC_ALL = "en_US.UTF-8";
    }
  ];
}
