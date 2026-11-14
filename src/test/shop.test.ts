import { describe,it,expect } from 'vitest';
import { enquiryLines,enquiryMessage,defaultSettings,type Item } from '@/lib/shop/model';
import { shopWhatsappLink } from '@/lib/whatsapp';
const item:Item={id:'00000000-0000-4000-8000-000000000001',name:'Boys Shirt',category:'shirt',gender:'Boys',level:'Lower Primary',description:'',colour:'',material:'',sizes:[{label:'10',price:120,status:'In stock'},{label:'12',price:130,status:'Out of stock'}],photos:[],photoUrls:[],sample_photo:null,is_sample:false,active:true};
describe('Uniform enquiries',()=>{
 it('includes size prices and total in the WhatsApp enquiry',()=>{const message=enquiryMessage(enquiryLines([{id:item.id,size:'10',quantity:2}],[item]));expect(message).toContain('2x Boys Shirt (size 10) K120 each — K240');expect(message).toContain('Total K240');});
 it('excludes out-of-stock sizes from ordering',()=>{const lines=enquiryLines([{id:item.id,size:'12',quantity:1}],[item]);expect(lines[0]?.available).toBe(false);expect(enquiryMessage(lines)).not.toContain('Boys Shirt');});
 it('excludes hidden uniforms from ordering',()=>{expect(enquiryLines([{id:item.id,size:'10',quantity:1}],[{...item,active:false}])[0]?.available).toBe(false);});
 it('uses the school WhatsApp number by default',()=>{expect(shopWhatsappLink(defaultSettings.whatsapp_number,'Order')).toBe('https://wa.me/260972235211?text=Order');});
});