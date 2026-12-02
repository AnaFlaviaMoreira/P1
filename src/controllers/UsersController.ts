import express, { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { User } from '../entity/Users';
import { PaginationServices } from '../services/PaginationServices';
import * as yup from 'yup';
import { Not } from 'typeorm';
import bcrypt from 'bcryptjs';
import { verifyToken } from '../middleweres/authMiddlewere';

const router = express.Router();


router.get('/',verifyToken, async (req: Request, res: Response) => {
    try {
        const userRepository = AppDataSource.getRepository(User);
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const result = await PaginationServices.paginate(userRepository, page, limit, { id: "DESC" }, ["situation"]);  
        res.status(200).json(result);
        return;
    } catch (error) {
        res.status(500).json({ message: 'Erro ao listar usuários.' });
        return;
    }
});

router.get('/:id',verifyToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({
            relations: ["situation"],
            where: { id: Number(id) }});
        if (!user) {
            res.status(404).json({ message: 'Usuário não encontrado.' });
            return;
        }
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Erro ao visualizar o usuário.' });
    }
});

router.post('/',verifyToken, async (req: Request, res: Response) => {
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

        //data.password = await bcrypt.hash(data.password, 10);

        const newUser = userRepository.create(data);
        await userRepository.save(newUser);
        res.status(201).json({
            message: 'Usuário criado com sucesso.',
            situation: newUser,
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao criar usuário.' });
    }
});

// Alterar somente a senha: PUT /users/:id/password
router.put('/:id/password',verifyToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data = req.body;
        const schema = yup.object().shape({
            password: yup.string().required('O campo password é obrigatório.').min(6, 'O campo password deve ter no mínimo 6 caracteres.'),
        });
        await schema.validate(data, { abortEarly: false });
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: Number(id) });
        if (!user) {
            res.status(404).json({ message: 'Usuário não encontrado.' });
            return;
        }
        // Criptografa a nova senha antes de salvar
        //user.password = await bcrypt.hash(data.password, 10);
        await userRepository.save(user);
        res.status(200).json({
            message: 'Senha do usuário atualizada com sucesso.',
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao editar senha do usuário.' });
    }
});

router.put('/:id',verifyToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data = req.body;
        const schema = yup.object().shape({
            name: yup.string().required('O campo name é obrigatório.').min(3, 'O campo name deve ter no mínimo 3 caracteres.'),
            email: yup.string().email('O email deve ser um email válido.').required('O campo email é obrigatório.'),
            situation: yup.number().required('O campo situation é obrigatório.').typeError('O campo situation deve ser um número.'),
        });
        await schema.validate(data, { abortEarly: false });
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: Number(id) });
        if (!user) {
            res.status(404).json({ message: 'Usuário não encontrado.' });
            return;
        }
        const existingUser = await userRepository.findOne({
            where: { email: data.email, id: Not(Number(id)) }
        });
        if (existingUser) {
            res.status(400).json({ message: 'Já existe um usuário cadastrado com este email.' });
            return;
        }
        // A senha só pode ser alterada pela rota /users/:id/password
        delete data.password;
        userRepository.merge(user, data);
        const updatedUser = await userRepository.save(user);
        res.status(200).json({
            message: 'Usuário atualizado com sucesso.',
            user: updatedUser,
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao editar usuário.' });
    }
});

router.delete('/:id',verifyToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ id: Number(id) });
        if (!user) {
            res.status(404).json({ message: 'Usuário não encontrado.' });
            return;
        }

        await userRepository.remove(user);
        res.status(200).json({ message: 'Usuário removido com sucesso!' });
    } catch (error) {
        res.status(500).json({ message: 'Erro ao remover usuário.' });
    }
});

export default router;