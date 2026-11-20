(function() {
	return {
		slug: "phasor",
		name: {
			"EN":"Phasor",
			"FR":"Phasor"
		},
		description:  {
			"EN":"",
			"FR":""
		},
		category: 1,
		is_timebased: false,
		shader: "trames/phasor/phasor.frag",
		linearisation:[0,3,5,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,30,31,31,32,33,34,36,36,37,38,39,40,41,42,43,44,45,46,48,49,50,51,51,52,53,54,55,56,58,59,60,61,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,76,77,78,79,81,82,83,83,84,85,87,88,89,89,90,91,93,94,95,95,96,98,99,99,100,102,103,104,104,105,107,108,108,109,111,111,112,113,114,115,116,117,118,119,120,120,121,123,123,124,125,126,127,128,128,129,130,130,132,132,133,134,135,136,137,137,138,139,140,141,142,143,144,145,146,147,148,149,149,150,152,153,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,213,214,215,216,217,218,219,220,221,222,223,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238,239,240,241,242,243,244,245,246,247,248,250,251,252,253,255],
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
					"EN":"Direction",
					"FR":"Orientation"
				},
				slug: "orientation",
				type: "slider",
				min: 0,
				max: 100,
				value: 100,
				step: 1,
				unit: "%",
				uniform: "orientation",
				process_to_uniform: function(input) {
					return input / 100;
				}
			},
			{
				label: {
					"EN":"Double mode",
					"FR":"Mode double"
				},
				slug: "double_mode",
				type: "checkbox",
				value: false,
				uniform: "double_mode",
				process_to_uniform: function(input) {
					return input ? 1 : 0;
				}
			}
		]
	}
})