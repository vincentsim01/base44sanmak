import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const { Pool } = pg;
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required in backend/.env');
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required in backend/.env');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const app = express();
const authBypassEnabled = process.env.ENABLE_AUTH_BYPASS === 'true' && process.env.NODE_ENV !== 'production';
app.use(cors({ origin: process.env.FRONTEND_ORIGIN?.split(',') || 'http://localhost:5173' }));
app.use(express.json({ limit: '5mb' }));
const TABLES = {
  products: ['id','name','sku','brand','category','quantity','min_stock_level','warehouse_location','unit_price','supplier','image_url','status','is_favourite','created_date','updated_date','created_by_id'],
  product_categories: ['id','name','value','color','created_date','updated_date','created_by_id'],
  suppliers: ['id','name','type','contact_name','email','phone','address','website','payment_terms','status','notes','is_favourite','created_date','updated_date','created_by_id'],
  supplier_categories: ['id','name','value','created_date','updated_date','created_by_id'],
  product_suppliers: ['id','product_id','product_name','supplier_id','supplier_name','unit_price','lead_time_days','min_order_qty','notes','created_date','updated_date','created_by_id'],
  customers: ['id','name','email','phone','company','address','customer_type','status','notes','is_favourite','created_date','updated_date','created_by_id'],
  stock_movements: ['id','product_id','product_name','type','quantity','reference','supplier_id','supplier_name','customer_id','customer_name','unit_price','purpose','destination','sale_price','purchase_price','profit','notes','created_date','updated_date','created_by_id'],
  customer_transactions: ['id','customer_id','customer_name','purpose','date','reference','status','notes','items','total_value','created_date','updated_date','created_by_id'],
  warehouse_zones: ['id','name','code','description','capacity','created_date','updated_date','created_by_id'],
};
const auth = (req,res,next) => {
  if (authBypassEnabled) {
    req.user = { id: 'local-dev-user', email: 'local-dev@stockflow.local', role: 'admin', name: 'Local Developer' };
    return next();
  }
  try { const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,''); if(!token) return res.status(401).json({message:'Sign in required'}); req.user=jwt.verify(token,process.env.JWT_SECRET); next(); } catch { return res.status(401).json({message:'Session expired. Please sign in again.'}); }
};
const requireAdmin = (req,res,next) => req.user?.role === 'admin' ? next() : res.status(403).json({message:'Administrator access required'});
const tokenFor = user => jwt.sign({ id:user.id, email:user.email, role:user.role, name:user.name },process.env.JWT_SECRET,{expiresIn:'7d'});
app.get('/api/health', async (_req,res) => { try { await pool.query('select 1'); res.json({ok:true,database:'connected'}); } catch(e) { res.status(500).json({ok:false,message:'Database connection failed'}); } });
app.post('/api/auth/register', async (req,res) => { const {name,email,password}=req.body||{}; if(!name||!email||!password||password.length<8) return res.status(400).json({message:'Name, valid email and password (at least 8 characters) are required'}); try { const count=await pool.query('select count(*)::int as count from app_users'); const role=count.rows[0].count===0?'admin':'user'; const hash=await bcrypt.hash(password,12); const result=await pool.query('insert into app_users(name,email,password_hash,role) values($1,lower($2),$3,$4) returning id,name,email,role',[name,email,hash,role]); const user=result.rows[0]; res.status(201).json({user,token:tokenFor(user)}); } catch(e) { res.status(e.code==='23505'?409:500).json({message:e.code==='23505'?'An account with this email already exists':'Could not create account'}); } });
app.post('/api/auth/login', async (req,res) => { const {email,password}=req.body||{}; const result=await pool.query('select id,name,email,role,password_hash from app_users where email=lower($1)',[email||'']); const user=result.rows[0]; if(!user||!(await bcrypt.compare(password||'',user.password_hash))) return res.status(401).json({message:'Incorrect email or password'}); delete user.password_hash; res.json({user,token:tokenFor(user)}); });
app.get('/api/auth/me',auth,async(req,res)=>{ const result=await pool.query('select id,name,email,role from app_users where id=$1',[req.user.id]); if(!result.rowCount) return res.status(401).json({message:'Account no longer exists'}); res.json({user:result.rows[0]}); });
function safeWhere(table, filter={}, start=1) { const cols=TABLES[table]; const entries=Object.entries(filter||{}).filter(([k,v])=>cols.includes(k)&&v!==undefined&&v!==null); return {sql:entries.length?' where '+entries.map(([k],i)=>`"${k}"=$${start+i}`).join(' and '):'',values:entries.map(([,v])=>v)}; }
function validTable(req,res,next){ if(!TABLES[req.params.table]) return res.status(404).json({message:'Unknown data resource'}); next(); }
app.use('/api/:table',auth,validTable);
app.get('/api/:table/count',async(req,res)=>{const {sql,values}=safeWhere(req.params.table,JSON.parse(req.query.filter||'{}'));const result=await pool.query(`select count(*)::int as count from "${req.params.table}"${sql}`,values);res.json({count:result.rows[0].count});});
app.get('/api/:table',async(req,res)=>{const table=req.params.table;const {sql,values}=safeWhere(table,JSON.parse(req.query.filter||'{}'));let order='';if(req.query.sort){const raw=String(req.query.sort);const desc=raw.startsWith('-');const col=raw.replace(/^[-+]/,'');if(TABLES[table].includes(col))order=` order by "${col}" ${desc?'desc':'asc'}`;}const limit=Math.min(Math.max(parseInt(req.query.limit||'500',10)||500,1),1000);const result=await pool.query(`select * from "${table}"${sql}${order} limit ${limit}`,values);res.json(result.rows);});
app.get('/api/:table/:id',async(req,res)=>{const result=await pool.query(`select * from "${req.params.table}" where id=$1`,[req.params.id]);if(!result.rowCount)return res.status(404).json({message:'Record not found'});res.json(result.rows[0]);});
app.post('/api/:table',requireAdmin,async(req,res)=>{const table=req.params.table;const data={...req.body,created_by_id:req.user.id};const entries=Object.entries(data).filter(([k,v])=>TABLES[table].includes(k)&&v!==undefined);if(!entries.length)return res.status(400).json({message:'No valid fields supplied'});const cols=entries.map(([k])=>`"${k}"`).join(',');const vals=entries.map((_,i)=>`$${i+1}`).join(',');const result=await pool.query(`insert into "${table}"(${cols}) values(${vals}) returning *`,entries.map(([,v])=>v));res.status(201).json(result.rows[0]);});
app.post('/api/:table/bulk',requireAdmin,async(req,res)=>{const table=req.params.table;const rows=Array.isArray(req.body)?req.body:[];if(!rows.length)return res.json([]);const client=await pool.connect();try{await client.query('begin');const output=[];for(const row of rows){const data={...row,created_by_id:req.user.id};const entries=Object.entries(data).filter(([k,v])=>TABLES[table].includes(k)&&v!==undefined);if(!entries.length)continue;const cols=entries.map(([k])=>`"${k}"`).join(',');const vals=entries.map((_,i)=>`$${i+1}`).join(',');const result=await client.query(`insert into "${table}"(${cols}) values(${vals}) returning *`,entries.map(([,v])=>v));output.push(result.rows[0]);}await client.query('commit');res.status(201).json(output);}catch(e){await client.query('rollback');res.status(400).json({message:e.message});}finally{client.release();}});
app.patch('/api/:table/bulk',requireAdmin,async(req,res)=>{const table=req.params.table;const {filter={},data={}}=req.body||{};const patch=Object.entries(data).filter(([k,v])=>TABLES[table].includes(k)&&!['id','created_date','created_by_id'].includes(k)&&v!==undefined);if(!patch.length)return res.status(400).json({message:'No valid update fields'});const where=safeWhere(table,filter,patch.length+1);const set=patch.map(([k],i)=>`"${k}"=$${i+1}`).join(',');const result=await pool.query(`update "${table}" set ${set}${where.sql} returning *`,[...patch.map(([,v])=>v),...where.values]);res.json(result.rows);});
app.patch('/api/:table/:id',requireAdmin,async(req,res)=>{const table=req.params.table;const entries=Object.entries(req.body||{}).filter(([k,v])=>TABLES[table].includes(k)&&!['id','created_date','created_by_id'].includes(k)&&v!==undefined);if(!entries.length)return res.status(400).json({message:'No valid update fields'});const set=entries.map(([k],i)=>`"${k}"=$${i+1}`).join(',');const result=await pool.query(`update "${table}" set ${set} where id=$${entries.length+1} returning *`,[...entries.map(([,v])=>v),req.params.id]);if(!result.rowCount)return res.status(404).json({message:'Record not found'});res.json(result.rows[0]);});
app.delete('/api/:table/bulk',requireAdmin,async(req,res)=>{const {sql,values}=safeWhere(req.params.table,req.body?.filter||{});await pool.query(`delete from "${req.params.table}"${sql}`,values);res.status(204).end();});
app.delete('/api/:table/:id',requireAdmin,async(req,res)=>{await pool.query(`delete from "${req.params.table}" where id=$1`,[req.params.id]);res.status(204).end();});
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({message:'Internal server error'});});
if (authBypassEnabled) console.warn('WARNING: Development auth bypass is enabled; do not expose this API.');
const port=Number(process.env.PORT||3000);app.listen(port,()=>console.log(`StockFlow API listening on http://localhost:${port}`));
