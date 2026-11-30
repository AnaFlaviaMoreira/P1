import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDescriptionAndPriceToProducts1796060000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // description: texto longo, logo depois do slug
        await queryRunner.query(`ALTER TABLE products ADD description TEXT NOT NULL AFTER slug;`);

        // price: decimal com 2 casas (ex.: 447.87), logo depois da description
        await queryRunner.query(`ALTER TABLE products ADD price DECIMAL(10,2) NOT NULL AFTER description;`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE products DROP COLUMN price;`);
        await queryRunner.query(`ALTER TABLE products DROP COLUMN description;`);
    }

}
