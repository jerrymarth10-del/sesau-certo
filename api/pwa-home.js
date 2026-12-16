// Installed application uses the same student platform as the browser.
module.exports = function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('Pragma','no-cache');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).end();}
 res.statusCode=302;
 res.setHeader('Location','/api/inject-quimica');
 return res.end();
};
