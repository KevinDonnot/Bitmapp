<template>
	<!-- START TEMPLATE -->

	<div class="menu_bar">
		<div id="title">Bitmapp</div>

		<div id="full_menu" :class="[skeleton == true ? 'skeleton' : '']">
			<ul id="menu">
				<li
					v-for="menu_element in general_menu"
					:key="menu_element.id"
					@mouseenter="show_dropdown($event, menu_element)"
					@mouseleave="
						hide_dropdown($event, 'menu_element', menu_element)
					"
				>
					<span :class="{ selected_menu: menu_element.selected }">
						{{ translations[menu_element.name][language]  }}
						<!-- {{ menu_element.name  }} -->
					</span>
				</li>
			</ul>
			<a href="https://bitmapp.cc" target="_blank" @mouseenter="clear_menu_selection">{{ translations.ABOUT[language] }}</a>
		</div>

		<div class="filename" v-if="skeleton == false">
			{{ image.filename }}
		</div>

		<div class="external_links" @mouseenter="clear_menu_selection">
			<div class="language_switcher">
				<span :class="[language == 'EN' ? 'active_language' : '']" @click="change_language($event, 'EN')">EN</span>
				<span :class="[language == 'FR' ? 'active_language' : '']" @click="change_language($event, 'FR')">FR</span>
			</div>

			<a href="https://www.instagram.com/bitmapp.cc/" target="_blank">Instagram</a>
			<a href="https://0ccfcfc6.sibforms.com/serve/MUIFANNEZF68S_rmfx-8mxylhjpiB9bhK8_A7aeoAeckmBmKMSWOy3-kxKzA9hHrkwnVKlx4Se_p-JmDDQGOq6uKfKebS2Wh12zchbcXqwqpsRl2r7BBxXgPPbD-9SEuzNNq9NaktN3K1y-VpYJtrb1rk8FGRAV-iefmpJVa7MEJBNjrD9LL6kZazQ_ZIadaf6CrYvR3CPe-HJgnow==" target="_blank">Newsletter</a>
			<a href="https://github.com/KevinDonnot/Bitmapp" target="_blank">Github</a>
		</div>
	</div>

	<!-- DROPDOWN -->
	<div
		class="dropdown"
		v-if="dropdown != false"
		:style="{ left: dropdown_x + 'px' }"
		@mouseleave="hide_dropdown($event, 'dropdown')"
	>
		<ul class="sub_menu shadow">
			<li
				v-for="dropdown_element in dropdown"
				:key="dropdown_element.id"
				:class="'dropdown_' + dropdown_element.menu_method"
				@click="exec_dropdown_method($event, dropdown_element.menu_method, dropdown_element.menu_parameter); hide_dropdown($event, 'dropdown')"
			>
				
				<template v-if="dropdown_element.menu_method == 'load_screen'">
					{{ dropdown_element.name[language] }}
				</template>
				<template v-else>
					{{ translations[dropdown_element.name][language] }}
				</template>

			</li>
		</ul>
	</div>
</template>

<script>

export default {
	components: {},
	data() {
		return {
			skeleton:skeleton,
			translations: translations,
			language: language,
			image: settings.image,
			general_menu: [
				{
					name: "FILE",
					selected: false,
					children: [
						{
							name: "NEW",
							menu_method: "new_image",
						},
						{
							name: "OPEN",
							menu_method: "open_image",
						},
						{
							name: "",
							menu_method: "separator",
						},
						{
							name: "SAVE_IMAGE",
							menu_method: "save_image",
						},
						/*{
							name: "PRINT",
							menu_method: "print",
						},*/
					],
				},
				{
					name: "SCREENS",
					selected: false,
					children: [],
				},
				{
					name: "SETTINGS",
					selected: false,
					children: [
						{
							name: "IMPORT_SETTINGS",
							menu_method: "import_settings",
						},
						{
							name: "EXPORT_SETTINGS",
							menu_method: "export_settings",
						},
					],
				},
			],
			dropdown: false,
			dropdown_x: 0,
			padding_left: 0,
		};
	},

	mounted: function () {

		// LANGUAGE CHANGE FROM THE NATIVE TAURI MENU
		if (is_tauri) {
			window.__TAURI__.event.listen("lang-changed", (event) => {
				this.change_language(null, event.payload);
			});
			window.__TAURI__.event.listen("menu-action", (event) => {
				this.exec_dropdown_method(null, event.payload);
			});
			window.__TAURI__.event.listen("screen-selected", (event) => {
				this.exec_dropdown_method(null, "load_screen", event.payload);
			});
			window.__TAURI__.core.invoke("set_language", { lang: this.language });

			// DISABLES NATIVE MENU ITEMS DURING LOADING (SKELETON)
			Vue.watch(skeleton, (value) => {
				window.__TAURI__.core.invoke("set_skeleton", { skeleton: value });
			});
			window.__TAURI__.core.invoke("set_skeleton", { skeleton: skeleton.value });
		}

		emitter.on("all_screens_loaded", () => {
			this.build_screen_menu();
		});
	},
	computed: {
	  console: () => console,
	  window: () => window
	},
	methods: {
		// BUILDS THE "SCREENS" MENU SORTED BY THE TRANSLATED SCREEN NAME (LOCALE-AWARE)
		// AND SENDS THE ORDERED LIST TO THE NATIVE TAURI MENU.
		build_screen_menu: function () {
			if (!settings.all_screens || settings.all_screens.length == 0) return;

			const locale = this.language.toLowerCase();
			const items = settings.all_screens.map((screen) => ({
				name: screen[0].name,
				menu_method: "load_screen",
				menu_parameter: screen[0].slug,
			}));

			items.sort((a, b) => {
				const name_a = a.name[this.language] || a.name.EN || a.menu_parameter;
				const name_b = b.name[this.language] || b.name.EN || b.menu_parameter;
				return name_a.localeCompare(name_b, locale);
			});

			this.general_menu[1].children = items;

			// SENDS THE ORDERED SCREEN LIST TO THE NATIVE TAURI MENU
			if (is_tauri) {
				window.__TAURI__.core.invoke("set_screens", {
					screens: items.map((item) => ({
						name: item.name,
						slug: item.menu_parameter,
					})),
				});
			}
		},

		show_dropdown: function (event, menu_element) {
			this.dropdown_x = event.target.getBoundingClientRect().left - this.padding_left;
			this.general_menu.forEach(function (item) {
				item.selected = false;
			});
			menu_element.selected = true;
			this.dropdown = menu_element.children;
		},
		clear_menu_selection: function () {
			this.dropdown = false;
			this.general_menu.forEach(function (item) {
				item.selected = false;
			});
		},
		hide_dropdown: function (event, source, menu_element) {
			if (source == "dropdown") {
				this.dropdown = [];
				this.general_menu.forEach(function (item) {
					item.selected = false;
				});
			} else {
				var toElement = event.toElement.parentNode;
				if (toElement.classList.contains("menu_bar")) {
					this.dropdown = [];
					menu_element.selected = false;
				}
			}
		},
		exec_dropdown_method: function (event, method, parameter) {
			if (skeleton.value) return;
			switch (method) {
				case "new_image":
					emitter.emit("show_load_panel");
					break;
				case "open_image":
					emitter.emit("open_image");
					break;
				case "save_image":
					emitter.emit("show_export_panel");
					break;
				case "export_settings":
					this.export_settings();
					break;
				case "import_settings":
					this.import_settings();
					break;

				case "load_screen":
					const screen_slug = parameter;
					emitter.emit("load_screen", {slug:screen_slug, view_init:false});
					emitter.emit("scroll_to_screen", screen_slug);
					break;
			}
			//this.hide_dropdown();
		},

		// BUILDS THE SETTINGS JSON: CURRENT SCREEN, SCREEN PARAMETERS,
		// COLOR_MODE, DOT_COMPENSATION AND LEVELS_* SETTINGS (EXCEPT LEVELS_LUT, RECOMPUTED).
		// NO IMAGE-RELATED DATA (FILE, DIMENSIONS, FORMAT) IS INCLUDED.
		build_settings_json: function () {
			const g = settings.global;
			const exported_settings = {
				color_mode: g.color_mode,
				dot_compensation: g.dot_compensation,
			};
			for (const key of Object.keys(g)) {
				if (key.startsWith("levels_") && key !== "levels_lut") {
					exported_settings[key] = g[key];
				}
			}
			const screen_settings = [];
			(settings.screen.settings || []).forEach((setting, index) => {
				screen_settings.push({ slug: setting.slug ?? null, index: index, value: setting.value });
			});
			return {
				app: "bitmapp",
				version: 1,
				screen: {
					slug: g.current_screen,
					name: settings.screen.name,
				},
				settings: exported_settings,
				screen_settings: screen_settings,
			};
		},

		export_settings: async function () {
			if (skeleton.value) return;
			const json = JSON.stringify(this.build_settings_json(), null, 2);
			const filename = "bitmapp-settings.json";
			if (is_tauri) {
				const path = await window.__TAURI__.dialog.save({
					defaultPath: filename,
					filters: [{ name: "JSON", extensions: ["json"] }],
				});
				if (!path) return;
				const bytes = new TextEncoder().encode(json);
				let binary = "";
				for (let i = 0; i < bytes.length; i += 0x8000) {
					binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
				}
				await window.__TAURI__.core.invoke("write_file", { path: path, data: btoa(binary) });
			} else {
				saveAs(new Blob([json], { type: "application/json" }), filename);
			}
		},

		import_settings: async function () {
			if (skeleton.value) return;
			let text = null;
			if (is_tauri) {
				const path = await window.__TAURI__.dialog.open({
					multiple: false,
					filters: [{ name: "JSON", extensions: ["json"] }],
				});
				if (!path) return;
				const b64 = await window.__TAURI__.core.invoke("read_file", { path: path });
				const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
				text = new TextDecoder().decode(bytes);
			} else {
				text = await new Promise((resolve) => {
					const input = document.createElement("input");
					input.type = "file";
					input.accept = ".json,application/json";
					input.style.display = "none";
					document.body.appendChild(input);

					const cleanup = () => input.remove();
					input.onchange = () => {
						const file = input.files && input.files[0];
						if (!file) {
							cleanup();
							return resolve(null);
						}
						const reader = new FileReader();
						reader.onload = () => {
							cleanup();
							resolve(reader.result);
						};
						reader.onerror = () => {
							cleanup();
							resolve(null);
						};
						reader.readAsText(file);
					};
					input.oncancel = () => {
						cleanup();
						resolve(null);
					};
					input.click();
				});
				if (text == null) return;
			}

			let data;
			try {
				data = JSON.parse(text);
			} catch (e) {
				alert("Le fichier sélectionné n'est pas un JSON valide.");
				return;
			}
			if (!this.validate_imported_settings(data)) return;
			emitter.emit("apply_imported_settings", data);
		},

		// CHECKS SETTINGS JSON COMPATIBILITY BEFORE APPLYING
		validate_imported_settings: function (data) {
			const fail = (message) => {
				alert(message);
				return false;
			};
			if (!data || typeof data !== "object" || Array.isArray(data)) {
				return fail("Ce fichier n'est pas un fichier de réglages Bitmapp valide.");
			}
			if (data.app !== "bitmapp") {
				return fail("Ce fichier n'est pas un fichier de réglages Bitmapp compatible.");
			}
			const slug = data.screen && data.screen.slug;
			if (typeof slug !== "string" || !settings.screen_set.includes(slug)) {
				return fail("La trame spécifiée dans ce fichier est inconnue.");
			}
			if (!Array.isArray(data.screen_settings)) {
				return fail("Le fichier de réglages est incomplet ou corrompu.");
			}
			if (!data.settings || typeof data.settings !== "object" || Array.isArray(data.settings)) {
				return fail("Le fichier de réglages est incomplet ou corrompu.");
			}
			if (data.settings.color_mode !== undefined && !["Gray", "sRGB", "CMYK"].includes(data.settings.color_mode)) {
				return fail("Le mode couleur du fichier de réglages est inconnu.");
			}
			return true;
		},

		change_language: function (event, new_language) {
			this.language = new_language;
			console.log("okok, changement")
			let cookie_date = new Date, tmp;
        	cookie_date.setFullYear(cookie_date.getFullYear()+10);
			document.cookie = "lang="+new_language+"; expires=" + cookie_date.toUTCString() + ";";
			if (is_tauri) {
				window.__TAURI__.core.invoke("set_language", { lang: new_language });
			}
			this.build_screen_menu();
		},
	},
};
</script>

<style scoped>


.menu_bar {
	position: relative;
	top: 0;
	left: 0;
	padding: 0;
	background-color: var(--dark_dark_grey);
	color: var(--light_light_grey);
	border-bottom: 1px solid var(--light_light_grey);
	width: 100vw;
	z-index: 10;
	height: var(--menu_bar_height);
	overflow: hidden;
}

.menu_bar > * {
	display: block;
	padding: var(--menubar_padding);
}

#title {
	position: absolute;
	font-family: "Ronzino";
	font-weight: bold;
	color: white;
	min-width: var(--image_legend_width);
}

.filename {
	position: absolute;
	top: 0;
	left: 400px;
	right: 400px;
	text-align: center;
}

#full_menu {
	position: absolute;
	left: calc(var(--image_legend_width) + 10px);
	padding-left: 0;
	top: 0px;
}

#full_menu > * {
	display: inline-block;
}

#menu > li {
	display: inline-block;
	height: 30px;
	top: 0px;
	margin-right: var(--menubar_elements_spacing);
	cursor: default;
}

#menu > li:hover {
	color: var(--light_green);
}

.selected_menu {
	color: var(--light_green);
}

.dropdown {
	position: absolute;
	color: var(--light_light_grey);
	left: 0;
	top: calc(var(--menu_bar_height));

	z-index: 11;
	padding: 0;
	opacity: 1;
}

.dropdown > ul {
	background-color: var(--dark_dark_grey);
	cursor: pointer;
	padding: var(--small_padding);
	padding-top: 5px;
	margin: 0;
}

.dropdown > ul > li {
	list-style-type: none;
	padding-bottom: 0.3rem;
	padding-top: 0.2rem;
}

.dropdown > ul > li:hover {
	color: var(--light_green);
	transition: color 0.1s linear;
}

.dropdown_separator {
	margin-top: 0.3rem;
	border-top: 1px solid var(--line_grey);
}

.external_links {
	position: absolute;
	right: 0;
	top: 0;
	cursor: pointer;
}

.language_switcher {
	display: inline-block;
	border-right: 1px solid var(--light_light_grey);
	padding-right: var(--menubar_elements_spacing);
}

.language_switcher > span {
	margin-left:5px;
	opacity: 0.5;
	cursor:pointer;
	transition: var(--gui_transition);
}

.language_switcher > span:hover {
	opacity: 1;
}

.language_switcher > span.active_language {
	color: var(--light_green);
	opacity: 1;
	pointer-events: none;
}



.external_links > a,
#full_menu > a {
	color: var(--light_light_grey);
	display: inline-block;
	text-decoration: none;
	margin-left: var(--menubar_elements_spacing);
}

.external_links > a:hover,
#full_menu > a:hover {
	color: var(--light_green);
}

#full_menu > a {
	margin-left: 0px;
}

ul {
	margin: 0;
	padding: 0;
	border: 0;
	font-size: 100%;
	vertical-align: baseline;
}

#full_menu.skeleton {
	opacity: 0.5;
	pointer-events: none;
}
</style>
