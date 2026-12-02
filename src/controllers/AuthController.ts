import express, { Request, Response } from 'express';
import { AuthServices } from '../services/AuthServices';
import { AppDataSource } from '../data-source';
import { User } from '../entity/Users';
import { PaginationServices } from '../services/PaginationServices';
import * as yup from 'yup';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { verifyToken } from '../middleweres/authMiddlewere';

const router = express.Router();

router.post('/', async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ message: 'Email e senha são obrigatórios.' });
            return;
        }

        const authServices = new AuthServices();
        const userData = await authServices.login(email, password);
        
        res.status(200).json({ 
            message: 'Login realizado com sucesso.',
            user: userData
         });
        return;

    } catch (error: any) {
        res.status(401).json({ 
            message: error.message || 'Erro ao realizar login.' });
        return;
    }
});

router.get('/validate-token', verifyToken, async (req: Request, res: Response) => {
    res.status(200).json({ message: 'Token válido.',
        user: (req as any).user
        });
});


router.post('/new-users', async (req: Request, res: Response) => {
    try {
        var data = req.body;
        const schema = yup.object().shape({
            name: yup.string().required('O campo name é obrigatório.').min(3, 'O campo name deve ter no mínimo 3 caracteres.'),
            email: yup.string().email('O email deve ser um email válido.').required('O campo email é obrigatório.'),
            password: yup.string().required('O campo password é obrigatório.').min(6, 'O campo password deve ter no mínimo 6 caracteres.'),
            situation: yup.number().required('O campo situation é obrigatório.').typeError('O campo situation deve ser um número.'),
        });
        await schema.validate(data, { abortEarly: false });
        
        const userRepository = AppDataSource.getRepository(User);
        const existingUser = await userRepository.findOne({
            where: { email: data.email }
        });
        if (existingUser) {
            res.status(400).json({ message: 'Já existe um usuário cadastrado com este email.' });
            return;
        }

        userRepository.create(data);
        const newUser = await userRepository.save(userRepository.create(data))
        res.status(201).json({
            message: 'Usuário criado com sucesso.',
            user: newUser
        });
        return;      
    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao criar usuário.' });
    }
});

router.post("/recover-password", async (req: Request, res: Response) => {
    try {
        var data = req.body;
        const schema = yup.object().shape({
            urlRecoverPassword: yup.string().url('O campo urlRecoverPassword deve ser uma URL válida.').required('O campo urlRecoverPassword é obrigatório.'),
            email: yup.string().email('O campo email deve ser um email válido.').required('O campo email é obrigatório.'),
        });
        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ email: data.email });

        if (!user) {
            res.status(404).json({ message: 'Usuário não encontrado.' });
            return;
        }

        user.recoverPassword = crypto.randomBytes(32).toString('hex');
        await userRepository.save(user);

        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });

        // Link que o usuário vai clicar para criar a nova senha
        const linkRecoverPassword = `${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}`;

        // Criar a variável com o conteúdo do e-mail
        var message_content = {
            from: process.env.EMAIL_FROM,
            to: data.email,
            subject: "Recuperar Senha",
            // Conteúdo do e-mail somente texto
            text: `Prezado(a) ${user.name}\n\n` +
                `Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.\n\n` +
                `Clique ou copie o link para criar uma nova senha em nosso sistema:\n` +
                `${linkRecoverPassword}\n\n` +
                `Esta mensagem foi enviada a você pela empresa ${process.env.APP}.\n\n` +
                `Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}. ` +
                `Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita ` +
                `o preenchimento de senhas e informações cadastrais.\n\n`,
            // Conteúdo do e-mail com HTML
            html: `Prezado(a) ${user.name}<br><br>` +
                `Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.<br><br>` +
                `Clique no link para criar uma nova senha em nosso sistema:<br>` +
                `<a href='${linkRecoverPassword}'>${linkRecoverPassword}</a><br><br>` +
                `Esta mensagem foi enviada a você pela empresa ${process.env.APP}.<br><br>` +
                `Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}. ` +
                `Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita ` +
                `o preenchimento de senhas e informações cadastrais.<br><br>`,
        };

        transporter.sendMail(message_content, (error) => {
            if (error) {
                console.log('Erro ao enviar email: ' + error.message);
                res.status(400).json({
                    message: `E-mail não enviado, tente novamente ou contate ${process.env.EMAIL_ADM}`,
                });
                return;
            }

            res.status(200).json({
                message: 'Enviado e-mail com instruções para recuperar a senha. Acesse a sua caixa de e-mail!',
                urlRecoverPassword: linkRecoverPassword,
            });
        });
        return;


    }catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao recuperar senha.' });
        return;
    }
});

router.post("/validate-recover-password", async (req: Request, res: Response) => {
    try {
        var data = req.body;
        const schema = yup.object().shape({
            recoverPassword: yup.string().required('A chave é obrigatória.'),
            email: yup.string().email('O campo email deve ser um email válido.').required('O campo email é obrigatório.'),
        });
        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ email: data.email, recoverPassword: data.recoverPassword });

        if (!user) {
            res.status(404).json({ message: 'A chave de recuperação é inválida.' });
            return;
        }

        res.status(200).json({
            message: 'A chave recuperar senha é válida',
        });
        return;

    }catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao validar chave de recuperação.' });
        return;
    }
});

router.put("/update-password", async (req: Request, res: Response) => {
    try {
        var data = req.body;
        const schema = yup.object().shape({
            recoverPassword: yup.string().required('A chave é obrigatória.'),
            email: yup.string().email('O campo email deve ser um email válido.').required('O campo email é obrigatório.'),
            password: yup.string().required('O campo password é obrigatório.').min(6, 'O campo password deve ter no mínimo 6 caracteres.'),
        });
        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);
            
        const user = await userRepository.findOneBy({ email: data.email, recoverPassword: data.recoverPassword });

        if (!user) {
            res.status(404).json({ message: 'A chave de recuperação é inválida.' });
            return;
        }   
        data.recoveryPassword = null;
        userRepository.merge(user, data);
        await userRepository.save(user);

        res.status(200).json({
            message: 'Senha atualizada com sucesso.',
        });
        return;

    }catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao atualizar senha.' });
        return;
    }
});



export default router;
