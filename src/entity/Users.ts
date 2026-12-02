import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, BeforeInsert, BeforeUpdate } from "typeorm";
import { Situations } from "./Situations";
import bcrypt from "bcryptjs";




@Entity("users")
export class User {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    name!: string;

    @Column({ unique: true })
    email!: string;

    @Column()
    password!: string;

    // Chave para recuperar a senha (fica vazia quando não há recuperação em andamento)
    @Column({ type: "varchar", unique: true, nullable: true })
    recoverPassword!: string | null;

    @ManyToOne(() => Situations, (situations) => situations.users)
    @JoinColumn({ name: "situationId" })
    situation!: Situations;

    @Column("timestamp", { default: () => "CURRENT_TIMESTAMP" })
    createdAt!: Date;

    @Column("timestamp", { default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt!: Date;

    @BeforeInsert()
    @BeforeUpdate()
    async hashPassword(): Promise<void> {
        // Só criptografa se a senha ainda não for um hash do bcrypt (começa com "$2"),
        // senão um save qualquer no usuário criptografaria o hash de novo
        if (this.password && !this.password.startsWith('$2')) {
            this.password = await bcrypt.hash(this.password, 10);
        }
    }

    async comparePassword(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
    }
}