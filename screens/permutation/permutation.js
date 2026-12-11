(function() {
	return {
		slug: "permutation",
		name: {
			"EN": "Permutation",
			"FR": "Permutation"
		},
		description: {
			"EN": "Tiling with a custom set of patterns (2 to 100 images) indexed by source image grayscales",
			"FR": "Pavage d’un ensemble de motifs personnalisable (2 à 100 images) indexés par le gris de l’image source"
		},
		is_timebased: false,
		possible_moire: true,
		has_framebuffer: false,
		has_custom_pipeline: false,
		shader: "screens/permutation/permutation.frag",
		maps: [
			{
				name: "permutation_default",
				path: "screens/permutation/images/permutation.png",
				minMag: "nearest"
			},
			/*{
				name: "symbols_icons",
				path: "screens/permutation/images/symbols_icons.png",
			},*/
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
				value: 0,
				step: 5,
				unit: "°",
				uniform: "angle",
				process_to_uniform: x => x * (Math.PI / 180)
			},
			{
				label: {
					"EN": "Patterns",
					"FR": "Motifs"
				},
				slug: "custom_patterns",
				type: "radio",
				value: 0,
				all_values: [
					{
						mode: 0,
						label: {
							"EN": "Default",
							"FR": "Défaut"
						}
					},
					{
						mode: 1,
						label: {
							"EN": "Custom",
							"FR": "Personnalisés"
						},
						custom_pattern_set: []
					}
				],
				uniform: "custom_patterns",
				process_to_uniform: x => x
			}
		],
		load_custom_patterns(url, steps) {
			for (let engine of settings.global.engines) {
				let gl = engine.gl;
				engine.delete_texture(engine.settings.custom_patterns_map);
				let custom_patterns_map = twgl.createTexture(
					gl,
					{
						src: url,
						flipY: true,
						wrap: gl.REPEAT,
						minMag: gl.NEAREST,
					},
					() => {
						engine.state.lut = false;
						engine.state.screen = false;
						engine.tick = 0;
					},
				);
				engine.settings["custom_patterns_map"] = custom_patterns_map;
				engine.settings["custom_patterns_map_steps"] = steps;
			}
		}
	};
});
