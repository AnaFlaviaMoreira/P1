import {DataSource} from "typeorm";
import { User } from "../entity/Users";
import { Situations } from "../entity/Situations";

export default class CreateUsersSeeds {
    public async run(dataSource: DataSource): Promise<void> {
        console.log('Iniciando a execução das seeds de usuários e situações...');
        const userRepository = dataSource.getRepository(User);
        const situationRepository = dataSource.getRepository(Situations);

        const existingUser = await userRepository.count();
        if (existingUser > 0) {
            console.log('A tabela "users" já contém dados. Nenhuma alteração será feita.');
            return;
        }
        const situations = await situationRepository.findOne({ where: {id: 1} });
        if (!situations) {
            console.log('Erro: Nenhuma situação encontrada com ID 1. Verifique se a tabela "situations" está populada.');
            return;
        }

        const users = [
            {
                id: 1,
                name: 'Ana',
                email: 'ana@ana.com.br',
                password: '123456',
                situation: situations,
            },
            {
                id: 2,
                name: 'Eduardo',
                email: 'eduardo@eduardo.com.br',
                password: '123456',
                situation: situations,
            }
        ];

        await userRepository.save(users);
        console.log('Seeds de usuários criadas com sucesso.');
    }
}