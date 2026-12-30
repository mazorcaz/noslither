/*
 * noslither main script
 * You can paste this into the console
 */

if (window.ns) {
	throw new Error('tried to load noslither twice');
}

(function(initfn) {
	if (document.readyState == 'loading') {
		document.addEventListener('DOMContentLoaded', initfn);
	} else {
		initfn();
	}
})(function() {

window.ns = {};
ns.active = true;
ns.apply = function() {
	ns.zoom.apply();
	ns.bot.apply();
	ns.cw.apply();
	ns.text.apply();
}

document.addEventListener('keydown', e => {
	if (playing) {
		if (e.code == 'KeyC') {
			ns.active = !ns.active;
			ns.apply();
		} else if (e.code == 'KeyB') {
			ns.bot.active = !ns.bot.active;
			ns.bot.apply();
		} else if (e.code == 'KeyW') {
			ns.cw.active = !ns.cw.active;
			ns.cw.apply();
		} else if (e.code == 'KeyT') {
			ns.text.active = !ns.text.active;
			ns.text.apply();
		}
	} 
});

ns.text = {}
ns.text.active = false;
ns.text.elem = document.createElement('div');
document.body.appendChild(ns.text.elem);
ns.text.elem.style.position = "absolute";
ns.text.elem.style.zIndex = "2147483647";
ns.text.elem.style.color = "white";
ns.text.elem.style.fontFamily = "monospace";
ns.text.render = function() {
	ns.text.elem.innerText = "";
	for (let i=0; i<slithers.length; i++) {
		let s = slithers[i];
		ns.text.elem.innerText += `[${i}] id=${s.id}`;
		ns.text.elem.innerText += '\n';
	}
}
ns.text.apply = function() {
	ns.text.elem.hidden = !ns.text.active;
}

ns.zoom = {};
ns.zoom.active = true;
ns.zoom.factor = 1;
ns.zoom.apply = function() {
	ns.zoom.applying = true;
	resize();
}

document.addEventListener('wheel', e => {
	ns.zoom.factor *= e.deltaY > 0 ? 0.8 : 1.2;
	if (ns.zoom.factor < 0.2) ns.zoom.factor = 0.2;
	if (ns.zoom.factor > 5) ns.zoom.factor = 5;
	ns.zoom.apply();
});

ns.cw = {};
ns.cw.active = true;
ns.cw.elem = document.createElement('canvas');
ns.cw.elem.style.position = "absolute";
ns.cw.elem.style.left = "0px";
ns.cw.elem.style.top = "0px";
ns.cw.elem.style.width = "100vw";
ns.cw.elem.style.height = "100vh";
ns.cw.elem.style.pointerEvents = "none";
ns.cw.elem.style.zIndex = "100";
document.body.appendChild(ns.cw.elem);
ns.cw.ctx = ns.cw.elem.getContext('2d');
ns.cw.starts = {};
ns.cw.ends = {};
ns.cw.dstarts = {};
ns.cw.dends = {};
ns.cw.times = {};
ns.cw.snakes = {};
ns.cw.heads = {};
ns.cw.dheads = {};
ns.cw.rads = {};
ns.cw.drads = {};
ns.cw.levels = {};
ns.cw.dlevels = {};
ns.cw.threats = {};
ns.cw.anims = new Set();
ns.cw.lt = Date.now();
ns.cw.fn = function() {
	ns.text.render();
	ns.cw.ctx.clearRect(0, 0, ns.cw.elem.width, ns.cw.elem.height);
	if (!ns.active || !ns.cw.active) return;
	requestAnimationFrame(ns.cw.fn);
	if (!playing) return;
	
	let ct = Date.now();
	let secs = (ct - ns.cw.lt) / 1000;
	if (secs > 0.1) secs = 0.1;
	ns.cw.lt = ct;

	let arcs = 0;
	
	for (let i=0; i<slithers.length; i++) {
		let snake = slithers[i];
		if (!snake) continue;
		if (snake.id == slither.id) continue;
		if (snake.dead || slither.dead) continue;
		
		let angs = [];

		let rl = snake.cfl;
		let first = true;
		let prevAng;
		let winding = 0;
		
		for (let j=snake.pts.length-1; j>=0; j--) {
			if (first) {
				rl -= (snake.chl || 0) + (snake.fchl || 0);
			} else {
				rl -= 1;
			}
			if (rl < 0) break;
			
			let pt = snake.pts[j];
			
			let dx = pt.xx+pt.fx - (slither.xx+slither.fx);
			let dy = pt.yy+pt.fy - (slither.yy+slither.fy);
			
			let ang = (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI);
			
			if (!first) {
				let sdiff = (((ang - prevAng) % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI)
				if (sdiff > Math.PI) sdiff -= 2*Math.PI;
				winding += sdiff;
			} else {
				first = false;
			}
			
			prevAng = ang;

			angs.push(ang);
		}
		
		if (Math.abs(winding) > 2 * Math.PI - 0.05) continue;
		
		if (angs.length < 10) continue;
		
		angs.sort(function(a, b) { return a - b });
		
		prevAng = angs[angs.length - 1];
		let maxDiff = 0;
		let maxLower = 0;
		let maxHigher = 0;
		
		for (let j=0; j<angs.length; j++) {
			let ang = angs[j];
			let diff = (ang - prevAng + Math.PI * 2) % (Math.PI * 2);
			if (diff > maxDiff) {
				maxDiff = diff;
				maxLower = prevAng;
				maxHigher = ang;
			}
			prevAng = ang;
		}
		
		let middle = (Math.PI + maxLower + 0.5 * maxDiff) % (2*Math.PI);
		
		if (ns.cw.threats[snake.id] ? maxDiff < Math.PI + 0.05 : maxDiff < Math.PI - 0.05) {
			ns.cw.threats[snake.id] = true;
			ns.cw.anims.add(snake.id);
			ns.cw.snakes[snake.id] = snake;
			ns.cw.times[snake.id] = ct;
			
			if (ns.cw.starts[snake.id] === undefined) ns.cw.starts[snake.id] = middle;
			if (ns.cw.ends[snake.id] === undefined) ns.cw.ends[snake.id] = middle;
			if (ns.cw.heads[snake.id] === undefined) ns.cw.heads[snake.id] = middle;
			if (ns.cw.rads[snake.id] == undefined) ns.cw.rads[snake.id] = 0;
			if (ns.cw.levels[snake.id] == undefined) ns.cw.levels[snake.id] = arcs;
			
			ns.cw.dstarts[snake.id] = maxLower;
			ns.cw.dends[snake.id] = maxHigher;
			
			let sdx = snake.xx+snake.fx - (slither.xx+slither.fx);
			let sdy = snake.yy+snake.fy - (slither.yy+slither.fy);
			let sang = (Math.atan2(sdy, sdx) + 2*Math.PI) % (2*Math.PI);
			ns.cw.dheads[snake.id] = sang;
			
			ns.cw.drads[snake.id] = 15;
			ns.cw.dlevels[snake.id] = arcs;
			
			arcs++;
		} else {
			ns.cw.threats[snake.id] = false;
			let close = (ns.cw.dstarts[snake.id] - ns.cw.dends[snake.id] + 2*Math.PI) % (2*Math.PI);
			close = (ns.cw.dends[snake.id] + 0.5 * close + 2*Math.PI) % (2*Math.PI);
			ns.cw.dstarts[snake.id] = close;
			ns.cw.dends[snake.id] = close;
			ns.cw.dheads[snake.id] = close;
			ns.cw.drads[snake.id] = 0;
			ns.cw.dlevels[snake.id] = arcs;
		}
	}
	
	for (const id of ns.cw.anims) {
		let snake = ns.cw.snakes[id];
		
		if (snake.dead || (
				ns.cw.starts[id] == ns.cw.dstarts[id] &&
				ns.cw.ends[id] == ns.cw.dends[id] &&
				ns.cw.heads[id] == ns.cw.dheads[id] &&
				ns.cw.rads[id] == ns.cw.drads[id] &&
				ns.cw.levels[id] == ns.cw.dlevels[id]
		)) {
			ns.cw.starts[snake.id] = undefined;
			ns.cw.ends[snake.id] = undefined;
			ns.cw.heads[snake.id] = undefined;
			ns.cw.rads[snake.id] = undefined;
			ns.cw.levels[snake.id] = undefined;
			ns.cw.dstarts[snake.id] = undefined;
			ns.cw.dends[snake.id] = undefined;
			ns.cw.dheads[snake.id] = undefined;
			ns.cw.drads[snake.id] = undefined;
			ns.cw.dlevels[snake.id] = undefined;
			ns.cw.anims.delete(id);
			continue;
		}
		
		let rad = Math.min(window.innerWidth, window.innerHeight) / 4;
		rad *= 1 + 0.2 * ns.cw.levels[id];
		
		ns.cw.ctx.beginPath();
		ns.cw.ctx.arc(
			window.innerWidth/2,
			window.innerHeight/2,
			rad,
			ns.cw.ends[id],
			ns.cw.starts[id]
		);
		ns.cw.ctx.strokeStyle = snake.cs;
		ns.cw.ctx.lineWidth = 8;
		ns.cw.ctx.lineCap = "round";
		ns.cw.ctx.stroke();
		
		let ddx = window.innerWidth/2 + Math.cos(ns.cw.heads[id]) * rad;
		let ddy = window.innerHeight/2 + Math.sin(ns.cw.heads[id]) * rad;
		ns.cw.ctx.beginPath();
		ns.cw.ctx.moveTo(ddx, ddy);
		ns.cw.ctx.arc(ddx, ddy, ns.cw.rads[id], 0, 2 * Math.PI);
		ns.cw.ctx.fillStyle = snake.cs;
		ns.cw.ctx.fill();
		
		let dstart = (ns.cw.dstarts[id] - ns.cw.starts[id] + 3*Math.PI) % (2*Math.PI) - Math.PI;
		let dend = (ns.cw.dends[id] - ns.cw.ends[id] + 3*Math.PI) % (2*Math.PI) - Math.PI;
		let dhead = (ns.cw.dheads[id] - ns.cw.heads[id] + 3*Math.PI) % (2*Math.PI) - Math.PI;
		let avg = (Math.abs(dstart) + Math.abs(dend) + Math.abs(dhead)) / 3;
		let time = avg / (Math.PI);
		
		if (Math.abs(dstart) <= 0.01) {
			ns.cw.starts[id] = ns.cw.dstarts[id];
		} else {
			let inc = secs * Math.abs(dstart) / time;
			inc = dstart < 0 ? Math.max(dstart * 0.5, -inc) : Math.min(dstart * 0.5, inc);
			ns.cw.starts[id] = (ns.cw.starts[id] + inc + 2*Math.PI) % (2*Math.PI);
		}
		
		if (Math.abs(dend) <= 0.01) {
			ns.cw.ends[id] = ns.cw.dends[id];
		} else {
			let inc = secs * Math.abs(dend) / time;
			inc = dend < 0 ? Math.max(dend * 0.5, -inc) : Math.min(dend * 0.5, inc);
			ns.cw.ends[id] = (ns.cw.ends[id] + inc + 2*Math.PI) % (2*Math.PI);
		}
		
		if (Math.abs(dhead) <= 0.01) {
			ns.cw.heads[id] = ns.cw.dheads[id];
		} else {
			let inc = secs * Math.abs(dhead) / time;
			inc = dhead < 0 ? Math.max(dhead * 0.5, -inc) : Math.min(dhead * 0.5, inc);
			ns.cw.heads[id] = (ns.cw.heads[id] + inc + 2*Math.PI) % (2*Math.PI);
		}
		
		let drad = ns.cw.drads[id] - ns.cw.rads[id];
		if (Math.abs(drad) <= 0.01) {
			ns.cw.rads[id] = ns.cw.drads[id];
		} else {
			let inc = secs * Math.abs(drad) / time;
			inc = drad < 0 ? Math.max(drad * 0.5, -inc) : Math.min(drad * 0.5, inc);
			ns.cw.rads[id] += inc;
		}
		
		let dlevel = ns.cw.dlevels[id] - ns.cw.levels[id];
		if (Math.abs(dlevel) <= 0.01) {
			ns.cw.levels[id] = ns.cw.dlevels[id];
		} else {
			let inc = secs * Math.abs(dlevel) / time;
			inc = dlevel < 0 ? Math.max(dlevel * 0.5, -inc) : Math.min(dlevel * 0.5, inc);
			ns.cw.levels[id] += inc;
		}
	}
}
ns.cw.apply = function() {
	ns.cw.resize();
	ns.cw.lt = Date.now();
	if (ns.active && ns.cw.active) {
		requestAnimationFrame(ns.cw.fn);
	}
}
ns.cw.resize = function() {
	ns.cw.elem.width = window.innerWidth;
	ns.cw.elem.height = window.innerHeight;
}
window.addEventListener("resize", ns.cw.resize);

ns.bot = {};
ns.bot.active = false;
ns.bot.food = null;
ns.bot.buckets = new Uint16Array(256);
ns.bot.fn = function() {
	if (!ns.active || !ns.bot.active) {
		kd_r = false;
		kd_l = false;
		ns.bot.food = null;
		return;
	}
	requestAnimationFrame(ns.bot.fn);
	if (!playing) return;

	let trad = slither.sp / (mamu * slither.scang * slither.spang) / 4;
	let tradSqr = trad * trad;
	
	let threats = [];
		
	ns.bot.buckets.fill(65535);

	for (let i=0; i<slithers.length; i++) {
		let snake = slithers[i];
		if (!snake) continue;
		if (snake.id == slither.id) continue;

		let partRad = snake.sc * 29;
		
		let hdx = snake.xx - slither.xx;
		let hdy = snake.yy - slither.yy;
		let hdistance = Math.sqrt(hdx * hdx + hdy * hdy);
		
		threats.push(snake);
		
		let rl = snake.cfl;
		let first = true;
		for (let j=snake.pts.length-1; j>=0; j--) {
			if (first) {
				rl -= (snake.chl || 0) + (snake.fchl || 0);
			} else {
				rl -= 1;
			}
			if (rl < 0) break;

			let pt = snake.pts[j];
			let dx = pt.xx - slither.xx;
			let dy = pt.yy - slither.yy;
			
			let ang = (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI);
			let bid = Math.floor(ang * 256 / (2 * Math.PI)) & 255;

			let distance = Math.max(0, Math.sqrt(dx ** 2 + dy ** 2) - partRad);
			if (distance < ns.bot.buckets[bid]) ns.bot.buckets[bid] = distance;
			
			let cos = Math.cos(slither.ang);
			let sin = Math.sin(slither.ang);
			let distanceLeftSqr = (slither.xx + sin * trad - pt.xx) ** 2 + (slither.yy - cos * trad - pt.yy) ** 2;
			let distanceRightSqr = (slither.xx - sin * trad - pt.xx) ** 2 + (slither.yy + cos * trad - pt.yy) ** 2;
			
			first = false;
		}
	}
	
	let valid = false;
	let bestang = 0;
	let best_closest_sd2 = 0;
	
	for (let x=-4000; x<=4000; x+=40) {
		for (let y=-4000; y<=4000; y+=40) {
			let d2 = x * x + y * y;
			
			let ang = (Math.atan2(y, x) + 2 * Math.PI) % (2*Math.PI);
			let bid = Math.floor(ang * 256 / (2 * Math.PI)) & 255;
			
			if (ns.bot.buckets[bid] * ns.bot.buckets[bid] > d2) {
				let xx = slither.xx + x;
				let yy = slither.yy + y;
				
				let add = true;
				let closest_sd2 = Infinity;
				
				for (let i=0; i<threats.length; i++) {
					let snake = threats[i];
					let sd2 = (snake.xx - xx) ** 2 + (snake.yy - yy) ** 2;
					if (sd2 < closest_sd2) closest_sd2 = sd2;
					if (sd2 <= d2 * 2) {
						add = false;
					}
				}
				
				if (add && closest_sd2 > best_closest_sd2) {
					best_closest_sd2 = closest_sd2;
					bestang = ang;
					valid = true;
				}
			}
		}
	}
	
	if (valid) {
		let sdiff = (bestang - slither.ang + 3*Math.PI) % (2*Math.PI) - Math.PI;
		if (Math.abs(sdiff) < 0.5) {
			kd_l = false;
			kd_r = false;
		} else if (sdiff > 0) {
			kd_l = false;
			kd_r = true;
		} else {
			kd_r = false;
			kd_l = true;
		}
	} else {
		console.log('no valid destinations!!! YOU ARE DOOMED');
	}
	
	/*if (threatc > 0) {
		let angle = Math.atan2(-threaty, -threatx);
		let diff = (angle - slither.ang);
		diff = Math.atan2(Math.sin(diff), Math.cos(diff));
		if (Math.abs(diff) < 0.1) {
			kd_l = false;
			kd_r = false;
		} else if (diff > 0) {
			kd_l = false;
			kd_r = true;
		} else if (diff < 0) {
			kd_r = false;
			kd_l = true;
		}
		return;
	}

	for (let i=0; i<foods.length; i++) {
		let food = foods[i];
		if (!food) continue;
		if (food.eaten_fr) continue;

		let distanceSqr = (slither.xx - food.xx) ** 2 + (slither.yy - food.yy) ** 2;
		let distance = Math.sqrt(distanceSqr);
		
		let cos = Math.cos(slither.ang);
		let sin = Math.sin(slither.ang);
		let distanceLeftSqr = (slither.xx + sin * trad - food.xx) ** 2 + (slither.yy - cos * trad - food.yy) ** 2;
		let distanceRightSqr = (slither.xx - sin * trad - food.xx) ** 2 + (slither.yy + cos * trad - food.yy) ** 2;

		if (distanceLeftSqr <= tradSqr) continue;
		if (distanceRightSqr <= tradSqr) continue;

		let angle = Math.atan2(food.yy - slither.yy, food.xx - slither.xx);
		let diff = (angle - slither.ang);
		diff = Math.atan2(Math.sin(diff), Math.cos(diff));

		let cost = distance + Math.abs(diff * 10) - (food.sz) * 200;
		if (cost < minCost) {
			minCost = cost;
			min = food;
		}
	}

	if (min) {
		let angle = Math.atan2(min.yy - slither.yy, min.xx - slither.xx);
		let diff = (angle - slither.ang);
		diff = Math.atan2(Math.sin(diff), Math.cos(diff));
		if (Math.abs(diff) < 0.1) {
			kd_l = false;
			kd_r = false;
		} else if (diff > 0) {
			kd_l = false;
			kd_r = true;
		} else if (diff < 0) {
			kd_r = false;
			kd_l = true;
		}
	}*/
}
ns.bot.apply = function() {
	if (ns.active && ns.bot.active) {
		requestAnimationFrame(ns.bot.fn);
	}
}

window.resize = function() {
	ww = Math.ceil(window.innerWidth);
	hh = Math.ceil(window.innerHeight);

	if (ww != lww || hh != lhh || ns.zoom.applying) {
		lww = ww;
		lhh = hh;
		ns.zoom.applying = false;
		svl_bg.style.width = ww + "px";
		svl_bg.style.height = hh + "px";
		svl.style.left = Math.round(ww / 2 - svlww / 2) + "px";
		svl.style.top = Math.round(hh / 2 - svlhh / 2) + "px";
		sbmc.style.width = ww + "px";
		sbmc.style.height = hh + "px";
		hsu = 0;
		if (mbi) {
			var sc = ww / 1245;
			mbi.width = 1245 * sc;
			hsu = Math.ceil(260 * sc);
			mbi.height = hsu;
			hh -= hsu
		}
		ww -= wsu;
		try {
			ocho.style.width = ww + "px";
			ocho.style.height = hh + "px";
			adsController.resize(ww, hh)
		} catch (e) {}
		reposEnterCode();
		if (buildia_shown) reposBuildia();
		if (partycity_shown) reposPartyCity();
		loch.style.bottom = 16 + hsu + "px";
		reposLbf();
		lbh.style.right = 4 + wsu + "px";
		lbs.style.right = 4 + wsu + "px";
		lbn.style.right = 64 + wsu + "px";
		lbp.style.right = lb_w + 64 + 16 + wsu + "px";
		loch.style.right = 16 + wsu + "px";
		plq.style.right = 10 + wsu + "px";
		clq.style.left = Math.floor(ww / 2 - 130) + "px";
		login.style.width = ww + "px";
		grqh.style.right = 20 + wsu + "px";
		etcoh.style.right = 20 + wsu + "px";
		csrvh.style.right = 20 + wsu + "px";
		if (teams_exist) {
			trumpbtnh.style.left = Math.round(ww / 2 + 290 / 2) + "px";
			trumpbtnh.style.top = Math.round(hh - 218) + "px";
			votetxth.style.left = Math.round(ww / 2 - 290 / 2) + "px";
			votetxth.style.top = Math.round(hh - 144) + "px";
			kamalabtnh.style.left = Math.round(ww / 2 - 290 / 2 - 202) + "px";
			kamalabtnh.style.top = Math.round(hh - 218) + "px"
		}
		reposGraphicsQuality();
		pskh.style.left = Math.round(ww * .25 - 44) + "px";
		nskh.style.left = Math.round(ww * .75 - 44) + "px";
		reposSkinStuff();
		pskh.style.top = Math.round(hh / 2 - 44) + "px";
		nskh.style.top = Math.round(hh / 2 - 44) + "px";
		ldmc.style.left = ww / 2 - 64 + "px";
		ldmc.style.top = hh / 2 - 64 + "px";
		reposBskbtns();
		reposCosbtns();
		var wdl = 1800;
		var dl = Math.sqrt(ww * ww + hh * hh);
		var nmww = Math.ceil(ww * wdl / dl);
		var nmhh = Math.ceil(hh * wdl / dl);
		if (nmww > 1500) {
			nmhh = Math.ceil(nmhh * 1500 / nmww);
			nmww = 1500
		}
		if (nmhh > 1500) {
			nmww = Math.ceil(nmww * 1500 / nmhh);
			nmhh = 1500
		}
		if (ns.active && ns.zoom.active) {
			nmww /= ns.zoom.factor;
			nmhh /= ns.zoom.factor;
		}
		if (hh < 560) lgbsc = Math.max(50, hh) / 560;
		else lgbsc = 1;
		var sc = Math.round(lgbsc * lgcsc * 1E5) / 1E5;
		if (sc == 1) {
			trf(login, "");
			login.style.top = "0px"
		} else {
			var lgt = Math.round(hh * (1 - lgbsc) * 1E5) / 1E5;
			login.style.top = -lgt + "px";
			trf(login, "scale(" + sc + "," + sc + ")")
		}
		if (mww != nmww || mhh != nmhh) {
			mww = nmww;
			mhh = nmhh;
			mc.width = mww;
			mc.height = mhh;
			mwwp50 = mww + 50;
			mhhp50 = mhh + 50;
			mwwp150 = mww + 150;
			mhhp150 = mhh + 150;
			mww2 = mww / 2;
			mhh2 = mhh / 2;
			rdgbg()
		}
		csc = Math.min(ww / mww, hh / mhh);
		trf(mc, "scale(" + csc + "," + csc + ")");
		mc.style.left = Math.floor(ww / 2 - mww / 2) + "px";
		mc.style.top = Math.floor(hh / 2 - mhh / 2) + "px"
	}
	redraw()
}

});

ns.apply();
console.log('noslither loaded successfully');
