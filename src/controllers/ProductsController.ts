import express, { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Products } from '../entity/Products';
import { PaginationServices } from '../services/PaginationServices';
import * as yup from 'yup';
import slugify from 'slugify';
import { Not } from 'typeorm';

const router = express.Router();

router.get('/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const productRepository = AppDataSource.getRepository(Products);
        // relations: traz junto a situação e a categoria do produto
        const product = await productRepository.findOne({
            where: { id: Number(id) },
            relations: ['productSituation', 'productCategory']
        });
        if (!product) {
            res.status(404).json({ message: 'Produto não encontrado.' });
            return;
        }

        res.status(200).json(product);
        return;
    }
    catch (error) {
        console.error('Erro ao visualizar produto:', error);
        res.status(500).json({ message: 'Erro ao visualizar produto.' });
        return;
    }
});

router.get('/', async (req: Request, res: Response) => {
    try {
        const productRepository = AppDataSource.getRepository(Products);

        const page = Number(req.query.page) || 1;

        const limit = Number(req.query.limit) || 10;

        const result = await PaginationServices.paginate(productRepository, page, limit, { id: "DESC" }, ["productSituation", "productCategory"]);

        res.status(200).json(result);
        return;
    }
    catch (error) {
        console.error('Erro ao listar produtos:', error);
        res.status(500).json({ message: 'Erro ao listar produtos.' });
        return;
    }
});

router.post('/', async (req: Request, res: Response) => {
    try {
        const data = req.body;
        const schema = yup.object().shape({
            name: yup.string().required('O campo name é obrigatório.').min(3, 'O campo name deve ter no mínimo 3 caracteres.').max(255, 'O campo name deve ter no máximo 255 caracteres.'),
            slug: yup.string().required('O campo slug é obrigatório.').min(3, 'O campo slug deve ter no mínimo 3 caracteres.').max(255, 'O campo slug deve ter no máximo 255 caracteres.'),
            description: yup.string().required('O campo descrição é obrigatório.').min(10, 'O campo description deve ter no mínimo 10 caracteres.'),
           
            price: yup
            .number()
            .required('O campo price é obrigatório.')
            .typeError('O campo price deve ser um número.')
            .positive('O campo price deve ser um número positivo.')
            .test(
                'is-decimal',
                'O campo price deve ter no máximo duas casas decimais.',
                (value) => /^\d+(\.\d{1,2})?$/.test(value?.toString() || '')

            ),
            productSituationId: yup.number().typeError('O campo productSituationId deve ser um número.').required('O campo productSituationId é obrigatório.').positive('O campo productSituationId deve ser um número positivo.').integer('O campo productSituationId deve ser um número inteiro.'),
            productCategoryId: yup.number().typeError('O campo productCategoryId deve ser um número.').required('O campo productCategoryId é obrigatório.').positive('O campo productCategoryId deve ser um número positivo.').integer('O campo productCategoryId deve ser um número inteiro.'),

        
        });
        await schema.validate(data, { abortEarly: false });
        data.slug = slugify(data.slug, { lower: true, strict: true });

        const productRepository = AppDataSource.getRepository(Products);

        const existingProduct = await productRepository.findOne({
            where: { slug: data.slug }
        });

        if (existingProduct) {
            res.status(400).json({ message: 'Já existe um produto cadastrado com este slug.' });
            return;
        }
        const newProduct = productRepository.create(data);

        await productRepository.save(newProduct);

        res.status(201).json({
            message: 'Produto cadastrado com sucesso!',
            product: newProduct
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        res.status(500).json({ message: 'Erro ao cadastrar produto.' });
    }
});

router.put('/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const data = req.body;

        const schema = yup.object().shape({
            name: yup.string().required('O campo name é obrigatório.').min(3, 'O campo name deve ter no mínimo 3 caracteres.').max(255, 'O campo name deve ter no máximo 255 caracteres.'),
            slug: yup.string().required('O campo slug é obrigatório.').min(3, 'O campo slug deve ter no mínimo 3 caracteres.').max(255, 'O campo slug deve ter no máximo 255 caracteres.'),
            description: yup.string().required('O campo descrição é obrigatório.').min(10, 'O campo description deve ter no mínimo 10 caracteres.'),
            price: yup
                .number()
                .required('O campo price é obrigatório.')
                .typeError('O campo price deve ser um número.')
                .positive('O campo price deve ser um número positivo.')
                .test(
                    'is-decimal',
                    'O campo price deve ter no máximo duas casas decimais.',
                    (value) => /^\d+(\.\d{1,2})?$/.test(value?.toString() || '')
                ),
            productSituationId: yup.number().typeError('O campo productSituationId deve ser um número.').required('O campo productSituationId é obrigatório.').positive('O campo productSituationId deve ser um número positivo.').integer('O campo productSituationId deve ser um número inteiro.'),
            productCategoryId: yup.number().typeError('O campo productCategoryId deve ser um número.').required('O campo productCategoryId é obrigatório.').positive('O campo productCategoryId deve ser um número positivo.').integer('O campo productCategoryId deve ser um número inteiro.'),
        });

        await schema.validate(data, { abortEarly: false });

        data.slug = slugify(data.slug, { lower: true, strict: true });

        const productRepository = AppDataSource.getRepository(Products);
        const product = await productRepository.findOneBy({ id: Number(id) });
        if (!product) {
            res.status(404).json({ message: 'Produto não encontrado.' });
            return;
        }

        // Não deixa usar um slug que já pertence a OUTRO produto
        const existingProduct = await productRepository.findOne({
            where: { slug: data.slug, id: Not(Number(id)) }
        });

        if (existingProduct) {
            res.status(400).json({ message: 'Já existe um produto cadastrado com este slug.' });
            return;
        }

        productRepository.merge(product, data);
        const updatedProduct = await productRepository.save(product);

        res.status(200).json({
            message: 'Produto atualizado com sucesso!',
            product: updatedProduct
        });
    }
    catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({ message: error.errors });
            return;
        }
        console.error('Erro ao atualizar produto:', error);
        res.status(500).json({ message: 'Erro ao atualizar produto.' });
        return;
    }
});

router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const productRepository = AppDataSource.getRepository(Products);
        const product = await productRepository.findOne({ 
            relations: ['productSituation', 'productCategory'],
            where: { id: Number(id) }
        });
        if (!product) {
            res.status(404).json({ message: 'Produto não encontrado.' });
            return;
        }

        await productRepository.remove(product);

        res.status(200).json({
            message: 'Produto removido com sucesso!'
        });
    }
    catch (error) {
        console.error('Erro ao deletar produto:', error);
        res.status(500).json({ message: 'Erro ao deletar produto.' });
        return;
    }
});

export default router;
