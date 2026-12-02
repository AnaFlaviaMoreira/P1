verificar se tem:   node -v   
##REQUISITOS
Node.js 22 ou superior

Criar arquivo package
npm init 

Instalar express p gerenciar requisições, rotas URLs
npm i express

instalar pacotes para suporte ao TypeScript 

npm i --save-dev @types/express
npm i --save-dev @types/node

instalar compilador projetos TypeScript e reiniciar quando o arquivo é modificado
npm i --save-dev ts-node

Compilar

npx tsc 

executar 
node dist/index.js

compilar arquivo TS Executar arquivo gerado
npm run start:watch

criar banco de dados mysql
CREATE DATABASE nodeapi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

encontrar database mysql
SHOW DATABASES;

acessar mysql no terminal
mysql -h localhost -u root -p

npm i typeorm --save

npm i reflect-metadata --save

npm i mysql2 --save
----------
manupular variaveis de ambiente
npm i dotenv --save

instalar os tipos de variaveis para o typescript
npm i --save-dev @types/dotenv


----------
Criar migração usada para criar a tabela no banco de dados
npx typeorm migration:create src/migration/CreateSituationsTable

npx typeorm migration:create src/migration/CreateUsersTable

npx typeorm migration:create src/migration/AddPasswordToUsers

npx typeorm migration:create src/migration/AddRecoverPasswordToUsers

---------
Executar as migrations
npx typeorm migration:run -d dist/data-source.js

Executar as seeds para cadastrar registro de teste nas tabelas no banco de dados.
node dist/run-seeds.js


--------
Validar formulário
npm i yup

-------
Permitir requisição externa
npm i cors
npm install --save-dev @types/cors

------
Converter slug automaticamente antes de salvar no banco de dados. 
npm i slugify

------
Instalar módulo para criptografar a senha
npm i --save bcryptjs

-----
Instalar os tipos de bcryptjs.
npm i --save-dev @types/bcryptjs

-----
Instalar dependência JWT para manipular autenticação.
npm i jsonwebtoken 

-----
Instalar os tipos do jsonwebtoken.
npm i --save-dev @types/jsonwebtoken


-----
Instalar modulo email
npm i nodemailer

npm i --save-dev @types/nodemailer