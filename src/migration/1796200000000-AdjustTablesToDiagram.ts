import { MigrationInterface, QueryRunner, TableForeignKey } from "typeorm";

// Ajusta as tabelas para ficarem iguais ao diagrama do banco de dados (Diagrama BD):
// - users.situation_id passa a se chamar situationId (chave estrangeira para situations)
// - users.password volta a ser NOT NULL
// - products.slug volta a ser NOT NULL
// - products.description passa de TEXT para LONGTEXT
export class AdjustTablesToDiagram1796200000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Remover a chave estrangeira antiga (users.situation_id -> situations.id)
        const usersTable = await queryRunner.getTable("users");
        const oldForeignKey = usersTable?.foreignKeys.find(fk => fk.columnNames.includes("situation_id"));
        if (oldForeignKey) {
            await queryRunner.dropForeignKey("users", oldForeignKey);
        }

        // 2. Renomear a coluna e deixá-la logo depois de recoverPassword, como no diagrama
        await queryRunner.query(`ALTER TABLE users CHANGE situation_id situationId INT NOT NULL AFTER recoverPassword`);

        // 3. Criar a chave estrangeira de novo, agora com o nome novo da coluna
        await queryRunner.createForeignKey("users", new TableForeignKey({
            columnNames: ["situationId"],
            referencedTableName: "situations",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
        }));

        // 4. Colunas que perderam o NOT NULL quando foram reposicionadas com MODIFY COLUMN
        await queryRunner.query(`ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE products MODIFY COLUMN slug VARCHAR(255) NOT NULL`);

        // 5. Descrição do produto como LONGTEXT
        await queryRunner.query(`ALTER TABLE products MODIFY COLUMN description LONGTEXT NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE products MODIFY COLUMN description TEXT NOT NULL`);
        await queryRunner.query(`ALTER TABLE products MODIFY COLUMN slug VARCHAR(255) NULL`);
        await queryRunner.query(`ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NULL`);

        const usersTable = await queryRunner.getTable("users");
        const newForeignKey = usersTable?.foreignKeys.find(fk => fk.columnNames.includes("situationId"));
        if (newForeignKey) {
            await queryRunner.dropForeignKey("users", newForeignKey);
        }

        await queryRunner.query(`ALTER TABLE users CHANGE situationId situation_id INT NOT NULL AFTER createdAt`);

        await queryRunner.createForeignKey("users", new TableForeignKey({
            columnNames: ["situation_id"],
            referencedTableName: "situations",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
        }));
    }

}
