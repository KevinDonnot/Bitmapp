(function() {
	return {
		slug: "benday",
		name: {
			"EN":"Ben Day",
			"FR":"Ben Day"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		url_info: "",
		category: 0,
		shader: "trames/benday/benday.frag",
		has_framebuffer: false,
		has_custom_pipeline: false,
		is_timebased: false,
		linearisation:[0,5,7,9,11,12,14,15,16,18,19,21,22,23,24,25,26,27,28,30,31,31,32,33,34,35,36,37,37,38,38,39,40,41,42,43,44,45,46,47,48,49,50,51,51,52,53,54,55,56,58,59,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,80,82,83,84,85,87,88,89,90,91,93,94,96,97,99,100,102,103,104,106,107,109,110,112,113,115,116,118,119,121,122,124,125,127,128,129,131,133,134,136,137,138,140,141,143,145,146,148,149,150,152,153,154,156,158,159,160,162,163,164,166,167,168,170,171,173,174,175,176,177,179,180,181,182,183,185,186,187,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,212,213,214,215,216,217,217,218,219,220,221,221,222,223,224,224,225,226,227,227,228,229,229,230,230,231,232,232,233,234,234,235,235,236,237,237,237,238,238,239,240,240,241,241,241,242,243,243,243,244,244,245,245,246,246,246,247,247,247,248,248,248,249,249,249,250,250,250,250,251,251,251,251,252,252,252,252,253,253,253,253,253,254,255],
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
				process_to_uniform: x => x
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
				color_mode: "Gray",
				uniform: "angle",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle red",
					"FR":"Angle rouge"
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
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle green",
					"FR":"Angle vert"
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
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle blue",
					"FR":"Angle bleu"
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
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle cyan",
					"FR":"Angle cyan"
				},
				slug: "angle_c",
				type: "slider",
				min: 0,
				max: 180,
				value: 20,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_c",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle magenta",
					"FR":"Angle magenta"
				},
				slug: "angle_m",
				type: "slider",
				min: 0,
				max: 180,
				value: 50,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_m",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle yellow",
					"FR":"Angle jaune"
				},
				slug: "angle_y",
				type: "slider",
				min: 0,
				max: 180,
				value: 45,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_y",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Angle black",
					"FR":"Angle noir"
				},
				slug: "angle_k",
				type: "slider",
				min: 0,
				max: 180,
				value: 0,
				step: 5,
				unit: "°",
				color_mode: "CMYK",
				uniform: "angle_k",
				process_to_uniform: function(input) {
					return input * (Math.PI / 180);
				}
			},
			{
				label: {
					"EN":"Randomness",
					"FR":"Aléa"
				},
				slug: "randomness_position",
				type: "slider",
				min: 0,
				max: 100,
				value: 0,
				step: 1,
				unit: "%",
				uniform: "randomness_position",
				process_to_uniform: x => x / 100
			}
		],

	}
});