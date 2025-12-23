import { CreateBucketCommand, S3Client } from '@aws-sdk/client-s3'

let endpoint: string | undefined; // AWS SDK usa endpoint automático
let forcePathStyle: boolean = false;
let credentials: {
      accessKeyId: string | undefined,
      secretAccessKey: string | undefined
  } | undefined; 

if (process.env.NODE_ENV === 'development'){
    // Si estamos en Docker, usamos el nombre del servicio 'localstack'
    // Si estamos ejecutando localmente, usamos 'localhost'
    const localstackHost = process.env.APP_ENV === 'docker' ? 'localstack' : 'localhost';
    endpoint = `http://${localstackHost}:${process.env.EXTERNAL_LOCALSTACK_PORT || 4566}`;
    forcePathStyle = true;
    credentials = {
        accessKeyId: 'test',
        secretAccessKey: 'test'
    };
} else { 
    // En producción, usar IAM roles (no credenciales explícitas)
    credentials = undefined;
    
    // Configurar endpoint si se especifica
    const vpc_endpoint = process.env.S3_VPC_ENDPOINT;
    const custom_endpoint = process.env.S3_ENDPOINT;
    
    if (vpc_endpoint) {
        endpoint = `https://${vpc_endpoint}`;
        forcePathStyle = true;
    } else if (custom_endpoint) {
        endpoint = custom_endpoint;
        forcePathStyle = false;
    } else {
        // Usar endpoint automático de AWS
        endpoint = undefined;
        forcePathStyle = false;
    }
}

const S3_CLIENT = new S3Client(
  {
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: endpoint,
  forcePathStyle: forcePathStyle,
  ...(credentials && credentials.accessKeyId && credentials.secretAccessKey
    ? { credentials: { accessKeyId: credentials.accessKeyId!, secretAccessKey: credentials.secretAccessKey! } }
    : {})
  }
);

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'crm-documents'

async function initS3DocumentStorage() {
    try {
      await S3_CLIENT.send(new CreateBucketCommand({ Bucket: BUCKET_NAME }))
      console.log('LocalStack bucket ready')
    } 
    catch (error:any) {
      console.log('Error:', error)
      if (error.name !== 'BucketAlreadyOwnedByYou') {
        console.error('Failed to create bucket:', error)
      }
    }
}

export { S3_CLIENT, BUCKET_NAME, initS3DocumentStorage }