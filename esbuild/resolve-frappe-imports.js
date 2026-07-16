const path = require("path");
const fs = require("fs");
const { app_list, apps_path } = require("./utils");

// Build a list of all include paths, same as sass_options.js
const app_paths = app_list.map((app) => path.resolve(apps_path, app));
const node_modules_paths = app_paths.map((app_path) => path.resolve(app_path, "node_modules"));
const include_paths = [...node_modules_paths, ...app_paths];

// Pattern: frappe/public/node_modules/<pkg>/<path>
const PUBLIC_NM_RE = /^frappe\/public\/node_modules\/(.+)/;

/**
 * Resolves @import "frappe/public/..." paths that the postcss2 plugin
 * cannot find because it only resolves against the temp dir and
 * node_modules -- not against the app include_paths used by Sass.
 */
module.exports = {
	name: "frappe-imports",
	setup(build) {
		build.onResolve({ filter: /^frappe\// }, (args) => {
			// Special case: frappe/public/node_modules/<pkg>/<rest>
			// In a bench setup, this maps to the shared node_modules dir.
			const nm_match = args.path.match(PUBLIC_NM_RE);
			if (nm_match) {
				const module_subpath = nm_match[1];
				for (const base of node_modules_paths) {
					const full_path = path.resolve(base, module_subpath);
					if (fs.existsSync(full_path)) {
						return { path: full_path, namespace: "file" };
					}
				}
			}

			// General case: resolve against include_paths (same as sass)
			for (const base of include_paths) {
				const full_path = path.resolve(base, args.path);
				if (fs.existsSync(full_path)) {
					return { path: full_path, namespace: "file" };
				}
			}
			// Fallback: resolve from the resolveDir
			const from_resolve_dir = path.resolve(args.resolveDir, args.path);
			if (fs.existsSync(from_resolve_dir)) {
				return { path: from_resolve_dir, namespace: "file" };
			}
		});
	},
};
