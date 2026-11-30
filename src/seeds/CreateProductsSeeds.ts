import { DataSource } from "typeorm";
import { Products } from "../entity/Products";
import { ProductSituations } from "../entity/ProductSituations";
import { ProductCategories } from "../entity/ProductCategories";

export default class CreateProductsSeeds {
    public async run(dataSource: DataSource): Promise<void> {
        console.log('Iniciando a execução das seeds para a tabela "products"...');
        const productRepository = dataSource.getRepository(Products);
        const productSituationRepository = dataSource.getRepository(ProductSituations);
        const productCategoryRepository = dataSource.getRepository(ProductCategories);

        const existingProducts = await productRepository.count();

        if (existingProducts > 0) {
            console.log('As seeds para a tabela "products" já foram executadas anteriormente. Nenhuma ação será realizada.');
            return;
        }

        const situation = await productSituationRepository.findOne({ where: {id: 1} });
        
        if (!situation) {
            console.log('Erro: Nenhuma situação encontrada com ID 1. Verifique se a tabela "product_situations" está populada.');
            return;
        }

        const category = await productCategoryRepository.findOne({ where: {id: 1} });
        
        if (!category) {
            console.log('Erro: Nenhuma categoria encontrada com ID 1. Verifique se a tabela "product_categories" está populada.');
            return;
        }

        const product = [
            Object.assign(new Products(), {
                name: 'Curso de node.js',
                slug: 'curso-de-node-js',
                price: 447.87,
                description: 'No Curso de Node.js é abordado o desenvolvimento de...',
                productSituationId: situation.id,
                productCategoryId: category.id,
            }),
            Object.assign(new Products(), {
                name: 'Curso de React.js',
                slug: 'curso-de-react-js',
                price: 467.57,
                description: 'No Curso de React.js é abordado o desenvolvimento de...',
                productSituationId: situation.id,
                productCategoryId: category.id,
            }),
            Object.assign(new Products(), {
                name: 'Curso de Node.js e React.js',
                slug: 'curso-de-node-js-e-react-js',
                price: 497.67,
                description: 'No Curso de Node.js e React.js é abordado o desenvolvimento de...',
                productSituationId: situation.id,
                productCategoryId: category.id,
            })
        ];


        await productRepository.save(product);

        console.log('Seeds para a tabela "products" executadas com sucesso!');
    }
}
