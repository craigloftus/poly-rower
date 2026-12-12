// Measure the installed GLB at the explorer's camera presets. These scores
// describe the silhouette only. Inspect the interior in colour and clay.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser = await chromium.launch({headless:true,channel:'chromium'});
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
try {
  const page = await browser.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2});
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  const model = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/characters/june.glb'));
  await page.goto(new URL('explorer.html?compare=pair',process.env.REVIEW_URL).href);
  const sha256 = hash(await (await model).body());
  assert.equal(sha256,hash(await readFile('public/characters/june.glb')));
  await page.waitForFunction(() => !document.querySelector('#status').textContent);
  await page.addStyleTag({content:'aside,#angles,#zoom,#wipe,figcaption,.compare-label {visibility:hidden}'});
  const results = {};
  for (const [name,selector] of Object.entries({
    portrait:'#reference',front:'#angles button:nth-child(1)',three_quarter:'#angles button:nth-child(2)',
    profile_left:'#angles button:nth-child(3)',back:'#angles button:nth-child(4)',
  })) {
    await page.locator(selector).evaluate(button => button.click());
    const rect = await page.locator('#compare img').evaluate(async img => {
      await img.decode();
      await Promise.all(document.getAnimations().map(a => a.finished));
      return img.getBoundingClientRect().toJSON();
    });
    // Crop both panes in the same 512-unit frame, from crown through chin.
    // Use the displayed reference rectangle directly, with no further fitting.
    const px = rect.width/512;
    const clip = {x:rect.left+106*px, y:rect.top+20*px, width:300*px, height:310*px};
    const viewer = await page.locator('#viewer').boundingBox();
    const art = await page.screenshot({clip});
    const render = await page.screenshot({clip:{...clip,x:viewer.x+viewer.width/2-150*px}});
    results[name] = await page.evaluate(async ([left,right])=>{
      async function mask(png) {
        const blob = await (await fetch('data:image/png;base64,'+png)).blob();
        const image = await createImageBitmap(blob);
        const {width,height} = image;
        const ctx = new OffscreenCanvas(width,height).getContext('2d');
        ctx.drawImage(image,0,0);
        const rgba = ctx.getImageData(0,0,width,height).data;
        const outside = new Uint8Array(width*height);
        const queue = [];
        function visit(i) {
          if (outside[i]) return;
          const distance = (rgba[i*4]-rgba[0])**2 + (rgba[i*4+1]-rgba[1])**2 + (rgba[i*4+2]-rgba[2])**2;
          if (distance>18**2) return;
          outside[i]=1;
          queue.push(i);
        }
        for (let y=0;y<height;y++) {
          visit(y*width);
          visit(y*width+width-1);
        }
        for (const i of queue) {
          if (i%width) visit(i-1);
          if (i%width<width-1) visit(i+1);
          if (i>=width) visit(i-width);
          if (i<outside.length-width) visit(i+width);
        }
        return outside;
      }
      const a = await mask(left), b = await mask(right);
      let intersection=0,union=0;
      for (let i=0;i<a.length;i++) {
        if (!a[i] && !b[i]) intersection++;
        if (!a[i] || !b[i]) union++;
      }
      return Number((100*intersection/union).toFixed(2));
    },[render,art].map(buf=>buf.toString('base64')));
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({sha256,silhouetteIoUPercent:results},null,2));
} finally {
  await browser.close();
}
