/**
 * 마음탐정단 정적 버전 로컬 서버 (static_server.js)
 * 
 * 브라우저의 CORS 보안 정책으로 인해 로컬 파일(file://)을 직접 브라우저로 실행하면
 * data/emotions.csv 및 data/questions.json 파일을 읽을 수 없습니다.
 * 이 초경량 Node.js 내장 서버는 로컬 환경에서 CORS 오류를 방지하기 위해 제공됩니다.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 5000;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
    let url = req.url;
    
    // 기본 페이지 설정 (루트 경로 접속 시 index.html 연결)
    if (url === '/') {
        url = '/index.html';
    }
    
    // 파일 경로 보안 결합
    const filePath = path.join(__dirname, url.split('?')[0]);
    
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            return res.end('파일을 찾을 수 없습니다.');
        }
        
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
    });
});

server.listen(PORT, '127.0.0.1', () => {
    console.log('==================================================');
    console.log('  마음탐정단(Mind Detective) 정적 로컬 서버 구동');
    console.log('==================================================');
    console.log(`▶ 로컬 접속 주소: http://127.0.0.1:${PORT}`);
    console.log('▶ 종료하려면 터미널에서 Ctrl + C를 누르세요.');
    console.log('--------------------------------------------------');
});
