import * as magic_wasm from "./libraries/magick_wasm.umd.js";

const imagick = window["magick-wasm"];


let init_magick_wasm = async function () {
	// GLOBAL VARIABLE
	const wasm_data = await fetch("./js/libraries/magick.wasm").then((res) =>
		res.arrayBuffer(),
	);
	await imagick.initializeImageMagick(wasm_data);
	imagick.grayProfile = await urlToUint8Array("./profiles/Dot_Gain_15.icc");
};

init_magick_wasm();
