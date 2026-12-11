(function() {
	return {
		slug: "hatching",
		name: {
			"EN": "Hatching",
			"FR": "Hachures"
		},
		description: {
			"EN": "Hatching network inspired by intaglio engraving, mixing dotted, solid and crosshatched lines",
			"FR": "Réseau de hachures inspiré de la gravure en taille-douce dont les lignes pointillées, pleines ou croisées se modulent"
		},
		is_timebased: false,
		possible_moire: true,
		has_framebuffer: false,
		has_custom_pipeline: true,
		shader: "screens/hatching/hatching.frag",
		maps: [
			{
				name: "hatching_mask",
				path: "screens/hatching/images/SOURCE_HACHURES_CENTRE_DEGRADE_PETIT4.png",
				minMag: "nearest"
			}
		],
		settings: [
			{
				label: {
					"EN": "Ruling",
					"FR": "Linéature"
				},
				slug: "ruling",
				type: "slider",
				min: 5,
				max: 180,
				value: 20,
				step: 5,
				unit: "lpi",
				uniform: "ruling",
				process_to_uniform: x => x
			},
			{
				label: {
					"EN": "Angle",
					"FR": "Angle"
				},
				slug: "angle",
				type: "slider",
				min: 0,
				max: 180,
				value: 45,
				step: 5,
				unit: "°",
				color_mode: "Gray",
				uniform: "angle",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Angle red",
					"FR": "Angle rouge"
				},
				slug: "angle_r",
				type: "slider",
				min: 0,
				max: 180,
				value: 15,
				step: 5,
				unit: "°",
				color_mode: "sRGB",
				uniform: "angle_r",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Angle green",
					"FR": "Angle vert"
				},
				slug: "angle_g",
				type: "slider",
				min: 0,
				max: 180,
				value: 45,
				step: 5,
				unit: "°",
				color_mode: "sRGB",
				uniform: "angle_g",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Angle blue",
					"FR": "Angle bleu"
				},
				slug: "angle_b",
				type: "slider",
				min: 0,
				max: 180,
				value: 75,
				step: 5,
				unit: "°",
				color_mode: "sRGB",
				uniform: "angle_b",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Angle cyan",
					"FR": "Angle cyan"
				},
				slug: "angle_c",
				type: "slider",
				min: 0,
				max: 180,
				value: 15,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_c",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Angle magenta",
					"FR": "Angle magenta"
				},
				slug: "angle_m",
				type: "slider",
				min: 0,
				max: 180,
				value: 45,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_m",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Angle yellow",
					"FR": "Angle jaune"
				},
				slug: "angle_y",
				type: "slider",
				min: 0,
				max: 180,
				value: 0,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_y",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Angle black",
					"FR": "Angle noir"
				},
				slug: "angle_k",
				type: "slider",
				min: 0,
				max: 180,
				value: 75,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_k",
				process_to_uniform: x => x * (Math.PI / 180)
			}
		],
		start(engine, callback) {


			engine.load_shaders({
				hatching: [
					"shaders/rect.vert",
					"screens/hatching/hatching.frag"
				],
				blur: [
					"shaders/rect.vert",
					"screens/hatching/blur.frag"
				]
			}, () => {
				engine.state.screen = false;
				engine.should_update = true;

				console.log("hatching shaders loaded")
				callback();
			});
		},
		update(engine, frames, callback) {		

			engine.settings.image = frames.lut.attachments[0];
			engine.draw(engine.material.hatching, engine.mesh.quad, frames.screen.framebuffer, [0, 0, engine.settings.canvas_width, engine.settings.canvas_height]);
			
			engine.settings.image = frames.screen.attachments[0];
			engine.draw(engine.material.blur, engine.mesh.quad, frames.external_fb.framebuffer, [0, 0, engine.settings.canvas_width, engine.settings.canvas_height]);
		
			engine.result = frames.external_fb.attachments[0];


			callback(engine.result);
			engine.should_update = false;
			engine.state.screen = true;


		}
	};
});
