let path = require("path");
let fs = require("fs");
let { apps_path, app_list } = require("./utils");

let app_paths = app_list.map((app) => path.resolve(apps_path, app));
let node_modules_path = app_paths.map((app_path) => path.resolve(app_path, "node_modules"));

const include_paths = [...node_modules_path, ...app_paths];

module.exports = {
	includePaths: include_paths,
	quietDeps: true,
	importer: function (url) {
		if (url.startsWith("~")) {
			url = url.slice(1);
		}
		// Handle CSS imports: resolve against includePaths and inline the content
		// so Sass doesn't pass them through as CSS @import, which would cause
		// PostCSS resolution failures in @frappe/esbuild-plugin-postcss2.
		if (url.endsWith(".css") || (url.endsWith(".scss") || url.endsWith(".sass"))) {
			// Try resolving against include_paths
			for (let base of include_paths) {
				let full_path = path.resolve(base, url);
				if (fs.existsSync(full_path)) {
					let contents = fs.readFileSync(full_path, "utf-8");
					return { contents };
				}
			}
		}
		return {
			file: url,
		};
	},
};
