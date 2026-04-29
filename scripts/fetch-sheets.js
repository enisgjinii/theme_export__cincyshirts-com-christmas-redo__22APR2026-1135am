const https = require('https');

const SHEET_ID = '1Nh3yAfVGSQOHAEJM_8dCIym-rk5bCZGb6XYVibwn3GE';
const URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv`;

https.get(URL, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log("Response starts with:", data.substring(0, 200));
  });
});
