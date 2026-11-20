<template>
	<!-- LEFT SIDEBAR -->

	<template v-if="!skeleton">
		<div id="screenbar" :class="['sidebar_left']">
			<!-- ALL SCREENS ON A GRID -->
			<div :class="{ screens: true, screens_with_image_setting: image_setting }">
				<template v-for="(category, index) in all_screens" :key="index">
					<div
						:class="['screen_picker_block', selected_screen == screen.slug ? 'selected_screen' : '']"
						v-for="screen in all_screens[index]"
						:key="screen.slug"
						@click="load_screen(screen.slug)"
					>
						<div class="screen_picker_title">{{ screen.name[language] }}</div>
						<img class="screen_picker_image" :src="'./trames/' + screen.slug + '/images/' + thumbnail_ball_source">
						<!-- <a class="screen_picker_info" :href="screen.url_info" target="_blank">?</a> -->
					</div>
				</template>
			</div>
		</div>
	</template>

	<template v-else>
		<div id="screenbar" class="sidebar_left skeleton">
			<!-- ALL SCREENS ON A GRID -->
			<div class="screens">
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
			</div>
		</div>
	</template>


</template>

<script>
export default {
	components: {},
	data() {
		return {
			skeleton:skeleton,
			language: language,
			global_settings: settings.global,
			screen: settings.screen,
			thumbnail_ball_source: "thumbnail_ball.gif",
			all_screens: settings.all_screens,
			selected_screen: "",
		};
	},
	mounted: function () {
		
		emitter.on('load_screen', (data) => {
			this.selected_screen = data.slug;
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

		load_all_screens: function() {
			//console.log("load all screens")
			if (Object.keys(settings.all_screens).length < 1) {

				// SCREEN PATH
				let screens_path = [];
				for (let screen_slug of settings.screen_set) {
					screens_path.push(screen_slug + '/' + screen_slug + '.js')
				}



				// QUERY SCREEN DESCRIPTIONS IN JS FILES
				$.getMultiScripts(screens_path, './trames/').done((...results) => {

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
	-webkit-box-shadow: 2px 2px 10px 3px black;
	box-shadow: 2px 2px 10px 3px black;
	/*background-color: var(--dark_dark_grey);*/
	background-color: var(--dark_grey);
}

.screens {
	margin-top:-1px;
	margin-left:-1px;
	display: grid;
	grid-template-columns: repeat(2, 1fr);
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
