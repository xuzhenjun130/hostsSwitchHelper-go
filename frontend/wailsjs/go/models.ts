export namespace main {
	
	export class Config {
	    id: string;
	    hosts: string;
	    name: string;
	    status: string;
	    ip?: string;
	
	    static createFrom(source: any = {}) {
	        return new Config(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.hosts = source["hosts"];
	        this.name = source["name"];
	        this.status = source["status"];
	        this.ip = source["ip"];
	    }
	}

}

