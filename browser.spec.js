import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import {original, exported} from './fixtures.js'
test('offline file comparison, downloads, checklist and mobile layout',async({page})=>{
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 await page.goto(pathToFileURL('dist/index.html').href)
 await page.screenshot({path:'docs/preview.jpg',quality:88,fullPage:true})
 await page.locator('#wordzone input').setInputFiles({name:'sample.docx',mimeType:'application/octet-stream',buffer:Buffer.from(original)})
 await page.locator('#pdfzone input').setInputFiles({name:'export.pdf',mimeType:'application/pdf',buffer:Buffer.from(exported)})
 await page.click('#run')
 await expect(page.locator('tbody tr')).toHaveCount(4)
 for(const id of ['json','html']){
 const download=page.waitForEvent('download')
 await page.click('#'+id)
 const body=await readFile(await (await download).path(),'utf8')
 expect(body).toContain('Possible change')
 if(id==='json')expect(JSON.parse(body).rows.length).toBe(4)
 }
 await page.click('#back');await page.click('#list');await page.fill('#urls','https://example.org/Portfolio')
 await page.click('#run');await expect(page.locator('.Found')).toHaveCount(1)
 await page.setViewportSize({width:375,height:812})
 await page.click('#theme')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
 await page.click('#back');await page.click('#demo')
 await expect(page.locator('tbody tr')).toHaveCount(5)
 expect(errors).toEqual([]);expect(requests).toEqual([])
})
test('keyboard filters and URL search leave exports intact on mobile',async({page})=>{
 await page.setViewportSize({width:375,height:812})
 await page.goto(pathToFileURL('dist/index.html').href)
 await page.click('#demo')
 const count=page.locator('#visible-count'), search=page.locator('#search')
 await page.focus('#filter')
 await page.keyboard.press('ArrowDown')
 await page.keyboard.press('Enter')
 await expect(count).toHaveText('Showing 3 of 5 links')
 for(const query of ['  /OLD ', '/blog', 'Blog']){
   await search.fill(query)
   await expect(count).toHaveText('Showing 1 of 5 links')
   await expect(page.locator('tbody tr')).toContainText('Possible change')
 }
 await search.fill('Portfolio')
 await expect(count).toHaveText('Showing 0 of 5 links')
 await expect(page.locator('#results')).toContainText('No matching links')
 const exportNote='JSON and HTML downloads include all links, regardless of filters or search.'
 await expect(page.getByText(exportNote,{exact:true})).toBeVisible()
 for(const id of ['json','html']){
   await expect(page.locator('#'+id)).toHaveAccessibleDescription(exportNote)
 }
 const download=page.waitForEvent('download')
 await page.click('#json')
 expect(JSON.parse(await readFile(await (await download).path(),'utf8')).rows).toHaveLength(5)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
 await page.click('#back')
 await page.click('#demo')
 await expect(search).toHaveValue('')
 await expect(count).toHaveText('Showing 5 of 5 links')
})
