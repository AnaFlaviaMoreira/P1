import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddSlugToProducts1796058910428 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("products", new TableColumn({
            name: "slug",
            type: "varchar",
            isUnique: true,
            isNullable: false,
        }));

        await queryRunner.query(`ALTER TABLE products MODIFY COLUMN slug VARCHAR(255) AFTER name;`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("products", "slug");
    }

}
