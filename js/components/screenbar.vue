<template>
	<!-- LEFT SIDEBAR -->
	<div id="screenbar" ref="screenbar" :class="['sidebar_left', { skeleton: skeleton, collapsed: collapsed }]">
		<div v-if="collapsed" class="sidebar_expand_hit left" :class="{ hovered: expand_hit_hovered }" @click="expand_sidebar" @mouseenter="set_expand_hit_hover(true)" @mouseleave="set_expand_hit_hover(false)"></div>

		<!-- ALL SCREENS ON A GRID -->
		<div :class="{ screens: true, screens_with_image_setting: image_setting }">
			<template v-if="!skeleton">
				<template v-for="(category, index) in all_screens" :key="index">
					<div
						:class="['screen_picker_block', selected_screen == screen.slug ? 'selected_screen' : '']"
						:data-screen-slug="screen.slug"
						v-for="screen in all_screens[index]"
						:key="screen.slug"
						@click="load_screen(screen.slug)"
					>
						<div class="screen_picker_title">{{ screen.name[language] }}</div>
						<img class="screen_picker_image" :src="'./screens/' + screen.slug + '/images/' + thumbnail_ball_source">
						<!-- <a class="screen_picker_info" :href="screen.url_info" target="_blank">?</a> -->
					</div>
				</template>
			</template>
			<template v-else>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
				<div class="screen_picker_block"></div>
			</template>
		</div>
	</div>


</template>

<script>
export default {
	data() {
		return {
			skeleton:skeleton,
			language: language,
			global_settings: settings.global,
			screen: settings.screen,
			thumbnail_ball_source: "thumbnail_ball.gif",
			all_screens: settings.all_screens,
			selected_screen: "",
			collapsed: false,
			expand_hit_hovered: false,
		};
	},
	mounted: function () {

		emitter.on('sidebar_hover', (data) => {
			if (data.side == "left") {
				this.expand_hit_hovered = data.active;
			}
		});

		emitter.on('load_screen', (data) => {
			this.selected_screen = data.slug;
		});

		emitter.on('scroll_to_screen', (screen_slug) => {
			this.scroll_to_screen(screen_slug);
		});

		emitter.on('all_screens_loaded', (trigger) => {
			this.all_screens = settings.all_screens;
		});

		this.load_all_screens();
	},

	methods: {
		load_screen: function(screen_slug) {
			emitter.emit("load_screen", {slug:screen_slug, view_init:false});
		},

		toggle_sidebar: function() {
			this.collapsed = !this.collapsed;
			document.documentElement.classList.toggle("sidebar_left_collapsed", this.collapsed);
			emitter.emit("sidebar_state", { side: "left", collapsed: this.collapsed });
			this.$nextTick(() => {
				emitter.emit("sidebar_toggled");
			});
		},

		expand_sidebar: function() {
			if (this.collapsed) {
				this.toggle_sidebar();
			}
		},

		set_expand_hit_hover: function(active) {
			this.expand_hit_hovered = active;
			emitter.emit("sidebar_hover", { side: "left", active: active });
		},

		scroll_to_screen: function(screen_slug) {
			if (!screen_slug) return;
			this.$nextTick(() => {
				const sidebar = this.$refs.screenbar;
				const target = sidebar && sidebar.querySelector(`[data-screen-slug="${screen_slug}"]`);
				if (!sidebar || !target) return;

				const sidebar_rect = sidebar.getBoundingClientRect();
				const target_rect = target.getBoundingClientRect();
				const visible_top = Math.max(sidebar_rect.top, 0);
				const visible_bottom = Math.min(sidebar_rect.bottom, window.innerHeight);
				let delta = 0;

				if (target_rect.top < visible_top) {
					delta = target_rect.top - visible_top;
				} else if (target_rect.bottom > visible_bottom) {
					delta = target_rect.bottom - visible_bottom;
				}

				if (Math.abs(delta) > 1) {
					sidebar.scrollBy({ top: delta, behavior: "smooth" });
				}
			});
		},

		load_all_screens: function() {
			//console.log("load all screens")
			if (Object.keys(settings.all_screens).length < 1) {

				// SCREEN PATH
				let screens_path = [];
				for (let screen_slug of settings.screen_set) {
					screens_path.push(screen_slug + '/' + screen_slug + '.js')
				}



				// QUERY SCREEN DESCRIPTIONS IN JS FILES
				$.getMultiScripts(screens_path, './screens/').done((...results) => {

					//console.log(results)
					// LOAD EACH SCREEN DESCRIPTION
					this.all_screens = [];

					for (let i = 0; i < results.length - 1; i++) {
						let result = results[i][0];
						let description = [eval(result)()];
						this.all_screens.push(description);
					}

					// STORE ALL SCREENS IN GLOBAL VARIABLE
					settings.all_screens = this.all_screens;
					emitter.emit("all_screens_loaded");

				});
			} else {
				this.all_screens = settings.all_screens;
				emitter.emit("all_screens_loaded");
			}
		},
	},
};
</script>

<style scoped>
/*LEFT SIDEBAR*/
.sidebar_left {
	shape-rendering: geometricPrecision;
	position: absolute;
	width: var(--sidebar_left_width);
	border-right: var(--gui_border);
	left: 0;
	height: 100%;
	z-index: 2;
	color: var(--light_light_grey);
	padding-top: 0;
	padding-bottom: var(--menu_bar_height);;
	overflow-y: auto;
	overflow-x: hidden !important;
	transition: width var(--sidebar_transition);
	-webkit-box-shadow: 2px 2px 10px 3px black;
	box-shadow: 2px 2px 10px 3px black;
	/*background-color: var(--dark_dark_grey);*/
	background-color: var(--dark_grey);
}

.sidebar_left.collapsed {
	width: var(--sidebar_collapsed_width);
	overflow: hidden;
	pointer-events: none;
}

.sidebar_left.collapsed .screens {
	transform: translateX(calc(var(--sidebar_collapsed_width) - var(--sidebar_left_width)));
}

.screens {
	width: var(--sidebar_left_width);
	margin-top:-1px;
	margin-left:-1px;
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	transition: transform var(--sidebar_transition);
}

.screen_picker_block {
	position: relative;
	width: 100%;
	aspect-ratio: 1;
	background-size: contain;
	background-blend-mode: multiply;
	padding: var(--small_padding);
	cursor: pointer;
	transition: var(--gui_transition);
	background-color: var(--dark_dark_grey);
	border-top:1px solid var(--light_light_grey);
	border-left:1px solid var(--light_light_grey);
}

.screen_picker_title {
	/*white-space: nowrap;*/
	color: white;
	text-transform: uppercase;
	font-weight: bold;
	transition: var(--gui_transition);

}

.screen_picker_image {
	position: absolute;
	top: 10%;
	margin-left: 2%;
	width: 85%;
	filter: invert(85%);
	transition: var(--gui_transition);
	pointer-events: none;
}

.screen_picker_block:hover > .screen_picker_image,
.screen_picker_block.selected_screen > .screen_picker_image {
	filter: invert(84%) sepia(48%) saturate(248%) hue-rotate(82deg) brightness(100%) contrast(104%);
}

.screen_picker_block:hover > .screen_picker_title,
.screen_picker_block.selected_screen > .screen_picker_title {
	color: var(--light_green);
}

.screen_picker_info {
	position: absolute;
	font-family: Arial;
	right: 4px;
	top: 4px;
	background-color: transparent;
	color: var(--light_light_grey);
	width: 18px;
	height: 18px;
	border-radius: 20px;
	padding-left: 5px;
	padding-top: 1px;
	text-decoration: none;
	opacity: 0;
	transition: opacity 0.3s;
	transition: var(--gui_transition);
}

.screen_picker_block:hover>.screen_picker_info {
	opacity: 1;
	color: var(--light_light_grey);
}

/*
@media screen and (max-width: 1800px) {
	.screen_picker_title { 
		font-size: 0.7777vw;
		line-height: 114%;
	}
}
*/
@media screen and (max-width: 1400px) {
	.screens {
		grid-template-columns: 1fr;
	}
	/*.screen_picker_title { 
		font-size: var(--small_text_size);
		line-height: var(--small_text_lh);
	}*/
}




/*////////////////////*/
/*SKELETON MODE*/
/*////////////////////*/

.skeleton {
	overflow-y: hidden !important;;
	/*background-color: var(--light_grey) !important;*/
}

.skeleton .screen_picker_block {
	border-top:1px solid var(--light_grey);
	border-left:1px solid var(--light_grey);
	background-color: var(--dark_grey) !important;
}

</style>
