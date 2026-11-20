<template>
	<!-- START TEMPLATE -->

	<div class="menu_bar" :style="hide_bar ? 'display: none;' : ''">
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
			<a href="https://bitmapp.cc" target="_blank">{{ translations.ABOUT[language] }}</a>
		</div>

		<div class="filename" v-if="skeleton == false">
			{{ image.filename }}
		</div>

		<div class="external_links">
			<div class="language_switcher">
				<span :class="[language == 'EN' ? 'active_language' : '']" @click="change_language($event, 'EN')">EN</span>
				<span :class="[language == 'FR' ? 'active_language' : '']" @click="change_language($event, 'FR')">FR</span>
			</div>

			<a href="https://www.instagram.com/bitmapp.cc/" target="_blank">Instagram</a>
			<a href="https://0ccfcfc6.sibforms.com/serve/MUIFANNEZF68S_rmfx-8mxylhjpiB9bhK8_A7aeoAeckmBmKMSWOy3-kxKzA9hHrkwnVKlx4Se_p-JmDDQGOq6uKfKebS2Wh12zchbcXqwqpsRl2r7BBxXgPPbD-9SEuzNNq9NaktN3K1y-VpYJtrb1rk8FGRAV-iefmpJVa7MEJBNjrD9LL6kZazQ_ZIadaf6CrYvR3CPe-HJgnow==" target="_blank">Newsletter</a>
			<a @click="window.alert('Soon on Github!');">Github</a>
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

// __TAURI_INTERNALS__ est injecté par Tauri v2 dans toutes les webviews
const is_tauri = typeof window !== "undefined" && (window.__TAURI__ || "__TAURI_INTERNALS__" in window);
const is_macos = /Macintosh|Mac OS X/.test(window.navigator.userAgent);
const hide_bar = is_tauri && is_macos;

export default {
	components: {},
	data() {
		return {
			skeleton:skeleton,
			translations: translations,
			language: language,
			image: settings.image,
			hide_bar: hide_bar,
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
						/*{
							name: "ADD_IMAGE",
							menu_method: "add_image",
						},
						{
							name: "IMAGE_SIZE",
							menu_method: "set_image_size",
						},
						{
							name: "",
							menu_method: "separator",
						},
						{
							name: "IMPORT_SETTINGS",
							menu_method: "import_settings",
						},
						{
							name: "EXPORT_SETTINGS",
							menu_method: "export_settings",
						},*/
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
			],
			dropdown: false,
			dropdown_x: 0,
			padding_left: 0,
		};
	},

	mounted: function () {

		// Changement de langue depuis le menu natif Tauri
		if (is_tauri && window.__TAURI__ && window.__TAURI__.event) {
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

			// Désactive les items du menu natif pendant le chargement (skeleton)
			Vue.watch(skeleton, (value) => {
				window.__TAURI__.core.invoke("set_skeleton", { skeleton: value });
			});
			window.__TAURI__.core.invoke("set_skeleton", { skeleton: skeleton.value });
		}

		emitter.on("all_screens_loaded", () => {
			
			this.general_menu[1].children = []
			let screen_menu_list = this.general_menu[1].children;
		

			for (let screen of settings.all_screens) {
				let screen_item = {
					name: screen[0].name,
					menu_method: "load_screen",
					menu_parameter: screen[0].slug,
				};
				screen_menu_list.push(screen_item);
			}

			screen_menu_list = screen_menu_list.sort(sort_alphabetical);

			// Envoie la liste des écrans au menu natif Tauri
			if (is_tauri && window.__TAURI__ && window.__TAURI__.core) {
				window.__TAURI__.core.invoke("set_screens", {
					screens: screen_menu_list.map((item) => ({
						name: item.name,
						slug: item.menu_parameter,
					})),
				});
			}

			// SORTING FUNCTION
			function sort_alphabetical(a, b) {
			    if (a.menu_parameter === b.menu_parameter) {
			        return 0;
			    }
			    else {
			        return (a.menu_parameter < b.menu_parameter) ? -1 : 1;
			    }
			}
		});
	},
	computed: {
	  console: () => console,
	  window: () => window
	},
	methods: {
		show_dropdown: function (event, menu_element) {
			this.dropdown_x = event.target.getBoundingClientRect().left - this.padding_left;
			menu_element.selected = true;
			this.dropdown = menu_element.children;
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

				case "load_screen":
					const screen_slug = parameter;
					emitter.emit("load_screen", {slug:screen_slug, view_init:false});
					break;
			}
			//this.hide_dropdown();
		},
		change_language: function (event, new_language) {
			this.language = new_language;
			console.log("okok, changement")
			let cookie_date = new Date, tmp;
        	cookie_date.setFullYear(cookie_date.getFullYear()+10);
			document.cookie = "lang="+new_language+"; expires=" + cookie_date.toUTCString() + ";";
			if (is_tauri && window.__TAURI__ && window.__TAURI__.core) {
				window.__TAURI__.core.invoke("set_language", { lang: new_language });
			}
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
	font-family: Favorit_bold;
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
	margin-right: 20px;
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
	padding-right: 20px;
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
	margin-left: 20px;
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
