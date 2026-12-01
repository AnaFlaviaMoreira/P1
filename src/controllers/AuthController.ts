import express, { Request, Response } from 'express';
import { AuthServices } from '../services/AuthServices';
import { AppDataSource } from '../data-source';
import { User } from '../entity/Users';
import { PaginationServices } from '../services/PaginationServices';
import * as yup from 'yup';
import crypto from 'crypto';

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

        res.status(200).json({
            message: 'Link de recuperação de senha gerado com sucesso.',
            urlRecoverPassword: `${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}`,
            key: user.recoverPassword,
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






export default router;
