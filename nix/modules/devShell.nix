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
        pkgs.just
        pkgs.ruby_3_4
        # Ruby's own Bundler is older than its RubyGems, and warns on every run.
        (pkgs.lib.hiPrio (pkgs.bundler.override { ruby = pkgs.ruby_3_4; }))
      ];
      env.BUNDLE_PATH = "vendor/bundle";

      env.LANG = "en_US.UTF-8";
      env.LC_ALL = "en_US.UTF-8";
    }
  ];
}
