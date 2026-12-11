let skeleton, language, emitter;


launch_app = () => {
	const { loadModule } = window["vue3-sfc-loader"];

	/////////////////////////
	////// CREATE APP //////
	const app = Vue.createApp({
		template: "<global></global>",
		globalProperties: {
			emitter: emitter,
		},
		components: {
			global: Vue.defineAsyncComponent(() =>
				loadModule("./js/components/global.vue", {
					moduleCache: {
						vue: Vue,
					},
					getFile(url) {
						return fetch(asset_url(url)).then((response) =>
							response.ok
								? response.text()
								: Promise.reject(response),
						);
					},
					addStyle(styleStr) {
						const style = document.createElement("style");
						style.textContent = styleStr;
						const ref =
							document.head.getElementsByTagName("style")[0] ||
							null;
						document.head.insertBefore(style, ref);
					},
					log(type, ...args) {
						console.log(type, ...args);
					},
				}),
			),
		},
	});

	app.config.globalProperties.asset_url = asset_url;

	console.info(`⚫⚪⚫⚪⚫ — Bitmapp ${APP_VERSION} — ⚫⚪⚫⚪⚫`);
	console.info(
		"Design and development: E+K — Élise Gay & Kévin Donnot (https://e-k.fr)\r\n—\r\nPlease contribute or report bugs on Github: https://github.com/KevinDonnot/Bitmapp\r\nIf you like this project, consider supporting on Patreon: https://www.patreon.com/c/kevindonnot\r\nInstagram: https://www.instagram.com/bitmapp.cc/\r\nContact: kevin@e-k.fr",
	);

	skeleton = Vue.ref(true);
	language = Vue.ref(language_preload);
	emitter = mitt();


	//// MOUNT!
	app.mount("#app");
};
