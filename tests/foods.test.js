import test from 'node:test';import assert from 'node:assert/strict';
import {FOODS,read,sum,amount,stepOf,alike,food} from '../js/foods.js';
const say=(t)=>read(t).items.map((i)=>[FOODS[i.f][0],Math.round(i.g)]);
const is=(t,want,miss=[])=>{assert.deepEqual(say(t),want,t);assert.deepEqual(read(t+' ').miss,miss,t)};
test('everyday phrases',()=>{
 is('2 eggs on toast',[['Boiled egg',100],['White toast',33]]);
 is('two boiled eggs, two slices of wholemeal toast with butter and a flat white',[['Boiled egg',100],['Brown toast',66],['Butter',10],['Flat white',200]]);
 is('chicken wrap and a medium latte',[['Chicken wrap',210],['Latte',350]]);
 is('chicken, rice and broccoli',[['Chicken breast',150],['White rice',180],['Broccoli',85]]);
 is('beans on toast',[['Baked beans',200],['White toast',33]]);
 is('Spag bol',[['Spaghetti bolognese',400]]);
 is('mac and cheese',[['Macaroni cheese',300]]);
 is("shepherd's pie",[['Cottage pie',350]]);
 is('shepherd’s pie',[['Cottage pie',350]]);
 is('bacon, lettuce and tomato sandwich',[['BLT',190]]);
 is('I had a bowl of porridge for breakfast',[['Porridge with semi-skimmed milk',250]])});
test('amounts',()=>{
 is('200g chicken breast',[['Chicken breast',200]]);is('200 g of chicken breast',[['Chicken breast',200]]);is('chicken breast 200g',[['Chicken breast',200]]);
 is('chicken 200g and rice 150g',[['Chicken breast',200],['White rice',150]]);
 is('1.5 bananas',[['Banana',150]]);is('half a banana',[['Banana',50]]);is('½ bagel',[['Bagel',43]]);is('1/2 pizza',[['Cheese and tomato pizza',45]]);
 is('half an avocado',[['Avocado',75]]);is('tin of beans',[['Baked beans',400]]);is('half a tin of beans',[['Baked beans',200]]);
 is('2 tbsp peanut butter',[['Peanut butter',30]]);is('a teaspoon of olive oil',[['Olive oil',5]]);is('4 squares of dark chocolate',[['Dark chocolate',20]]);
 is('large latte',[['Latte',490]]);is('a small banana',[['Banana',70]]);is('eggs x3',[['Boiled egg',150]]);is('3x eggs',[['Boiled egg',150]]);
 is('pint of lager',[['Lager',568]]);is('2 pints of beer',[['Lager',1136]]);is('6oz steak',[['Steak',170]]);is('a dozen eggs',[['Boiled egg',600]]);is('0.5kg chicken',[['Chicken breast',500]])});
test('wording that once went wrong',()=>{is('large glass of red wine',[['Red wine',245]]);is('kfc 3 pieces and fries',[['Fried chicken',390],['Oven chips',165]]);is('whole pizza',[['Whole pizza',340]]);is('a whole bagel',[['Bagel',85]]);is('chicken caesar salad',[['Caesar salad',280]])});
test('set meals open up into their parts',()=>{assert.deepEqual(say('fish and chips'),[['Battered fish',200],['Chip shop chips',300]]);assert.equal(say('full English breakfast').length,7);assert.deepEqual(say('fish and chips and mushy peas').at(-1),['Mushy peas',120])});
test('nothing is silently dropped',()=>{
 is('chicken and dragonfruit',[['Chicken breast',150]],['dragonfruit']);is('kimchi stew',[['Beef stew',350]],['kimchi']);is('some nonsense blah',[],['nonsense blah']);
 const r=read('');assert.deepEqual([r.items,r.miss,r.hints],[[],[],[]])});
test('small typing slips still match',()=>{is('bananna',[['Banana',100]]);is('brocolli',[['Broccoli',85]]);is('yogurt',[['Low-fat fruit yoghurt',125]]);is('lasagna',[['Lasagne',350]])});
test('a half-typed last word offers foods instead of an error',()=>{const r=read('2 eggs and porr');assert.deepEqual(r.miss,[]);assert.ok(r.hints.includes('Porridge with semi-skimmed milk'));assert.deepEqual(read('xqzzt').miss,['xqzzt'])});
test('sums, steps and wording',()=>{
 const c=FOODS.findIndex((f)=>f[0]==='Chicken breast'),e=FOODS.findIndex((f)=>f[0]==='Boiled egg'),b=FOODS.findIndex((f)=>f[0]==='Baked beans'),l=FOODS.findIndex((f)=>f[0]==='Latte');
 assert.deepEqual(sum([{f:c,g:200}]),{k:296,p:64});assert.equal(amount({f:e,g:100}),'2 eggs (100 g)');assert.equal(amount({f:e,g:50}),'1 egg (50 g)');assert.equal(amount({f:c,g:200}),'200 g');assert.equal(amount({f:b,g:200}),'Half tin (200 g)');assert.equal(amount({f:l,g:350}),'1 cup (350 ml)');
 assert.equal(stepOf(e),50);assert.equal(stepOf(c),25);
 assert.ok(alike(c).includes(FOODS.findIndex((f)=>f[0]==='Chicken thigh')));assert.equal(alike(c)[0],c);assert.ok(alike(c).length<=16)});
test('the table is sound',()=>{const names=new Map();for(const [n,also,k,p,g] of FOODS){assert.ok(k>=0&&k<=900&&p>=0&&p<=90&&g>0&&g<700,n);assert.ok(p*4<=k+12,n+' has more protein than calories allow');for(const a of [n,...also]){const key=read(a+' ').items;assert.equal(key.length,1,a+' should be one food');assert.equal(FOODS[key[0].f][0],n,a)}}});
test('odd input never breaks it',()=>{for(const t of ['<b>egg</b>','🍕🍕','1/0 eggs','9999999 eggs','-5 eggs','...,,,','constructor','__proto__ toString','a'.repeat(5000),'egg '.repeat(400)]){const r=read(t);assert.ok(Array.isArray(r.items));for(const i of r.items)assert.ok(i.g>0&&i.g<=5000,t)}});
