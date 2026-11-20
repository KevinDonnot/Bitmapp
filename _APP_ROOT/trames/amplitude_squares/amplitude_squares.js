(function() {
	return {
		slug: "amplitude_squares",
		name: {
			"EN":"Amplitude (squares)",
			"FR":"Amplitude (carrés)"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		url_info: "",
		category: 2,
		shader: "trames/amplitude_squares/amplitude_squares.frag",
		has_framebuffer:false,
		is_timebased: false,
		linearisation:[0,2,2,2,3,3,3,4,4,4,5,5,5,6,6,6,7,7,7,8,8,9,9,9,10,10,11,11,11,12,12,12,13,13,14,14,14,15,15,16,16,16,17,17,18,18,18,19,19,20,20,21,21,22,22,22,23,23,24,24,25,25,26,26,27,27,27,28,29,29,30,30,31,31,31,32,32,33,33,34,35,35,36,36,37,37,38,38,39,39,40,40,41,42,42,43,44,44,45,45,46,47,47,48,49,49,50,51,51,52,52,52,53,54,54,55,56,57,58,59,59,60,61,61,62,63,63,64,65,66,66,67,68,68,69,70,71,72,73,74,75,75,76,77,78,78,79,81,82,82,83,84,85,86,87,88,89,90,90,92,93,94,95,96,97,98,99,100,101,103,103,104,105,107,108,109,110,112,113,114,115,116,117,119,120,121,123,124,125,127,128,129,130,132,133,134,136,137,138,140,141,142,144,145,147,149,150,152,153,154,156,158,159,160,162,163,165,167,168,170,171,173,175,176,178,180,181,183,184,186,188,190,192,194,195,197,199,201,203,205,207,209,211,213,214,217,219,221,224,227,230,232,236,240,244,255],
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
				value: 45,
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
				value: 15,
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
				value: 45,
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
				value: 0,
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
				value: 75,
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
			},
			{
				label: {
					"EN":"Optical mode",
					"FR":"Mode optique"
				},
				slug: "deform",
				type: "checkbox",
				value: false,
				uniform: "deform",
				process_to_uniform: x => x ? 0 : 1
			}
		]
	}
})