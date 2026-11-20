(function () {
	return {
		slug: "permutation",
		name: {
			"EN":"Permutation",
			"FR":"Permutation"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		url_info: "",
		category: 0,
		shader: "trames/permutation/permutation.frag",
		is_timebased: false,
		maps: [
			{
				name: "permutation_default",
				path: "trames/permutation/images/permutation.png",
			},
			/*{
				name: "symbols_icons",
				path: "trames/permutation/images/symbols_icons.png",
			},*/
		],

		settings: [
			{
				label: {
					"EN":"Ruling",
					"FR":"Linéature"
				},
				slug: "ruling",
				type: "slider",
				min: 5,
				max: 180,
				value: 20,
				step: 5,
				unit: "lpi",
				uniform: "ruling",
				process_to_uniform: function(input) {
					return input
				}
			},
			{
				label: {
					"EN":"Angle",
					"FR":"Angle"
				},
				slug: "angle",
				type: "slider",
				min: 0,
				max: 180,
				value: 0,
				step: 5,
				unit: "°",
				uniform: "angle",
				process_to_uniform: (x) => (x * Math.PI) / 180,
			},
			{
				label: {
					"EN":"Patterns",
					"FR":"Motifs"
				},
				slug: "custom_patterns",
				type: "radio",
				value: 0,
				all_values: [
					{
						mode: 0,
						label: {
							"EN":"Default",
							"FR":"Défaut"
						}
					},
					{
						mode: 1,
						label: {
							"EN":"Custom",
							"FR":"Personnalisés"
						},
						custom_pattern_set: []
					},
				],
				uniform: "custom_patterns",
				process_to_uniform: (x) => x,
			},
		],

		load_custom_patterns(url, steps) {
			for (let engine of settings.global.engines) {
				let gl = engine.gl;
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
						engine.state.trame = false;
						engine.tick = 0;
					},
				);
				engine.settings["custom_patterns_map"] = custom_patterns_map;
				engine.settings["custom_patterns_map_steps"] = steps;
			}
		},
	};
});
