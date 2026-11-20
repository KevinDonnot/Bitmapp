let inch_to_mm = 25.4;

////////////////////////
////////////////////////
// MASTER GLOBAL VARIABLE
////////////////////////
////////////////////////

// let language = "EN";

let default_settings = {
	global: {
		color_mode: "Gray",
		format_x: 254,
		format_y: 254,
		resolution: 600,
		definition_x: 0,
		definition_y: 0,
		view_scale: [],
		size: 0,
		levels_black: 0,
		levels_white: 255,
		levels_grey: 128,
		levels_black_offset: 0,
		levels_white_offset: 0,
		levels_lut: [],
		current_screen: "delaunay",
		start_time: new Date().getTime(),
		time: 0,
		device_pixel_ratio: 1,
		//gain_compensation: "none",
		gain_compensation: "offset_coated",
		engines: [],
	},

	screen_set: [

		"delaunay",
		"worley",
		"euclid_round",
		"hybrid",
		"voronoi",
		"turing",
		"worms",
		"turbot",
		"perlin",
		"simplex",
		"cells_perlin",
		"cells_simplex",
		"steinrucken",
		"gabor",
		"phasor",
		"jacquard",
		"blue_noise",
		"white_noise",
		"error_diffusion",
		"error_diffusion_block",
		"bayer",
		"macpaint",
		"hatching",
		"amplitude_squares",
		"benday",
		"amplitude_circles",
		"amplitude_wavelets",
		"truchet",
		"euclid_elliptic",
		"euclid_line",
		"amplitude_martens",
		"permutation",
		
	],

	all_screens: [],
	screen: {
		loaded: false
	},

	image: {
		source: "",
		filename: "",
		resolution: "",
		ratio: 1
	},

	all_images: [],

	engine: {}
};

let settings = structuredClone(default_settings);

let dot_compensation_curves = {
	"none": 			[0, 1, 2, 3, 4, 5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81,  82,  83,  84,  85,  86,  87,  88,  89,  90,  91,  92,  93,  94,  95,  96,  97,  98,  99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255],
	"offset_uncoated":  [0, 1, 2, 3, 4, 5,  6,  7,  9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 32, 33, 34, 35, 37, 38, 39, 40, 41, 43, 44, 45, 46, 48, 49, 50, 51, 53, 54, 55, 56, 57, 59, 60, 61, 62, 64, 65, 66, 67, 69, 70, 71, 72, 74, 75, 76, 77, 79, 80, 81, 82, 84, 85, 86, 87, 89, 90, 91, 92, 93, 94, 95,  97,  98,  99, 100, 101, 102, 103, 104, 105, 106, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 119, 119, 120, 121, 122, 123, 124, 125, 126, 126, 127, 128, 129, 130, 131, 132, 132, 133, 134, 135, 136, 137, 138, 139, 139, 140, 141, 142, 143, 144, 144, 145, 146, 147, 148, 149, 149, 150, 151, 152, 153, 154, 154, 155, 156, 157, 158, 159, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 206, 207, 208, 209, 210, 211, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 239, 240, 241, 241, 242, 243, 243, 244, 245, 245, 246, 247, 247, 248, 249, 250, 250, 251, 252, 252, 253, 254, 254, 255],
	"offset_coated":    [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23, 25, 26, 28, 30, 32, 34, 35, 37, 39, 41, 42, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 170, 171, 172, 173, 174, 175, 175, 176, 177, 178, 179, 180, 180, 181, 182, 183, 184, 185, 185, 186, 187, 188, 189, 190, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 236, 237, 238, 239, 240, 240, 241, 242, 242, 243, 244, 244, 245, 245, 246, 247, 247, 248, 249, 249, 250, 251, 251, 252, 252, 253, 254, 254, 255],

}



////////////////////////////
////////////////////////////


async function urlToUint8Array(url) {
	const response = await fetch(url);
	if (!response.ok) throw new Error('failed to fetch')
	const arrayBuffer = await response.arrayBuffer();
	return new Uint8Array(arrayBuffer);
}


// HELPER FUNCTION TO GET MULTIPLE SCRIPTS AND CALLBACK WHEN ALL LOADED
$.getMultiScripts = function(arr, path) {
	var _arr = $.map(arr, function(scr) {
		return $.getScript((path || "") + scr);
	});

	_arr.push($.Deferred(function(deferred) {
		$(deferred.resolve);
	}));

	return $.when.apply($, _arr);
}

$.ajaxSetup({
  cache: true
});

// HELPER FUNCTION TO CONVERTE BYTES TO HUMAN READABLE FORMAT
function humanFileSize(bytes, dp = 1, language) {
	const thresh = 1000;
	if (Math.abs(bytes) < thresh) {
		return bytes + ' B';
	}
	let units;
	if (language == "EN") {
		units = ['kB', 'MB', 'GB', 'TB', 'PB']
	} else {
		units = ['Ko', 'Mo', 'Go', 'To', 'Po']
	}
	let u = -1;
	const r = 10 ** dp;
	do {
		bytes /= thresh;
		++u;
	} while (Math.round(Math.abs(bytes) * r) / r >= thresh && u < units.length - 1);
	return bytes.toFixed(dp) + ' ' + units[u];
}

// GET ASPECT RATIO
function getDevicePixelRatio() {
	var mediaQuery;
	var is_firefox = navigator.userAgent.toLowerCase().indexOf('firefox') > -1;
	if (window.devicePixelRatio !== undefined && !is_firefox) {
		return window.devicePixelRatio;
	} else if (window.matchMedia) {
		mediaQuery = "(-webkit-min-device-pixel-ratio: 1.5),\
		          (min--moz-device-pixel-ratio: 1.5),\
		          (-o-min-device-pixel-ratio: 3/2),\
		          (min-resolution: 1.5dppx)";
		if (window.matchMedia(mediaQuery).matches) {
			return 1.5;
		}
		mediaQuery = "(-webkit-min-device-pixel-ratio: 2),\
		          (min--moz-device-pixel-ratio: 2),\
		          (-o-min-device-pixel-ratio: 2/1),\
		          (min-resolution: 2dppx)";
		if (window.matchMedia(mediaQuery).matches) {
			return 2;
		}
		mediaQuery = "(-webkit-min-device-pixel-ratio: 0.75),\
		          (min--moz-device-pixel-ratio: 0.75),\
		          (-o-min-device-pixel-ratio: 3/4),\
		          (min-resolution: 0.75dppx)";
		if (window.matchMedia(mediaQuery).matches) {
			return 0.7;
		}
	} else {
		return 1;
	}
}